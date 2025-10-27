import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export interface Event {
  id: string;
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  ticket_price: number;
  base_prize: number;
  prize_increment: number;
  status: 'pending' | 'active' | 'ended' | 'completed';
  winner_number: number | null;
  created_at: string;
}

export interface Ticket {
  id: string;
  event_id: string;
  ticket_number: number;
  buyer_name: string;
  buyer_email: string;
  buyer_phone: string;
  purchased_at: string;
  is_winner: boolean;
}
