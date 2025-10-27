import { createClient } from 'npm:@supabase/supabase-js@2.57.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
};

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 200,
      headers: corsHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const now = new Date().toISOString();

    const { data: events, error: eventsError } = await supabase
      .from('events')
      .select('id')
      .eq('status', 'active')
      .lt('end_time', now)
      .is('winner_number', null);

    if (eventsError) throw eventsError;

    const results = [];

    for (const event of events || []) {
      const { data: tickets, error: ticketsError } = await supabase
        .from('tickets')
        .select('ticket_number')
        .eq('event_id', event.id)
        .eq('payment_confirmed', true);

      if (ticketsError) {
        results.push({ event_id: event.id, error: ticketsError.message });
        continue;
      }

      if (!tickets || tickets.length === 0) {
        const { error: cancelError } = await supabase
          .from('events')
          .update({ status: 'cancelled' })
          .eq('id', event.id);

        results.push({
          event_id: event.id,
          status: 'cancelled',
          reason: 'no_confirmed_tickets',
          error: cancelError?.message,
        });
        continue;
      }

      const randomIndex = Math.floor(Math.random() * tickets.length);
      const winnerNumber = tickets[randomIndex].ticket_number;

      const { error: updateEventError } = await supabase
        .from('events')
        .update({
          winner_number: winnerNumber,
          status: 'completed',
        })
        .eq('id', event.id);

      if (updateEventError) {
        results.push({ event_id: event.id, error: updateEventError.message });
        continue;
      }

      const { error: updateTicketError } = await supabase
        .from('tickets')
        .update({ is_winner: true })
        .eq('event_id', event.id)
        .eq('ticket_number', winnerNumber);

      results.push({
        event_id: event.id,
        winner_number: winnerNumber,
        status: 'success',
        ticket_error: updateTicketError?.message,
      });
    }

    return new Response(
      JSON.stringify({
        message: 'Auto-draw completed',
        processed: results.length,
        results,
      }),
      {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
        },
      }
    );
  }
});
