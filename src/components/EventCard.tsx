import { useState, useEffect } from 'react';
import { Calendar, Clock, DollarSign, Ticket, Trophy } from 'lucide-react';
import { Event, supabase } from '../lib/supabase';

interface EventCardProps {
  event: Event;
  onBuyTicket: (event: Event) => void;
}

export default function EventCard({ event, onBuyTicket }: EventCardProps) {
  const [ticketCount, setTicketCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState('');
  const [currentPrize, setCurrentPrize] = useState(event.base_prize);

  useEffect(() => {
    fetchTicketCount();
    const subscription = supabase
      .channel(`event-${event.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'tickets',
        filter: `event_id=eq.${event.id}`
      }, () => {
        fetchTicketCount();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [event.id]);

  useEffect(() => {
    const timer = setInterval(() => {
      updateTimeLeft();
    }, 1000);

    updateTimeLeft();

    return () => clearInterval(timer);
  }, [event.start_time, event.end_time]);

  useEffect(() => {
    setCurrentPrize(event.base_prize + (ticketCount * event.prize_increment));
  }, [ticketCount, event.base_prize, event.prize_increment]);

  const fetchTicketCount = async () => {
    const { count } = await supabase
      .from('tickets')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', event.id);

    setTicketCount(count || 0);
  };

  const updateTimeLeft = () => {
    const now = new Date().getTime();
    const startTime = new Date(event.start_time).getTime();
    const endTime = new Date(event.end_time).getTime();

    if (now < startTime) {
      const diff = startTime - now;
      setTimeLeft(formatTimeLeft(diff, 'Inicia em: '));
    } else if (now >= startTime && now < endTime) {
      const diff = endTime - now;
      setTimeLeft(formatTimeLeft(diff, 'Termina em: '));
    } else {
      setTimeLeft('Evento encerrado');
    }
  };

  const formatTimeLeft = (ms: number, prefix: string) => {
    const hours = Math.floor(ms / (1000 * 60 * 60));
    const minutes = Math.floor((ms % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((ms % (1000 * 60)) / 1000);
    return `${prefix}${hours}h ${minutes}m ${seconds}s`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getStatusColor = () => {
    const now = new Date().getTime();
    const startTime = new Date(event.start_time).getTime();
    const endTime = new Date(event.end_time).getTime();

    if (now < startTime) return 'bg-blue-500';
    if (now >= startTime && now < endTime) return 'bg-green-500';
    return 'bg-gray-500';
  };

  const getStatusText = () => {
    const now = new Date().getTime();
    const startTime = new Date(event.start_time).getTime();
    const endTime = new Date(event.end_time).getTime();

    if (now < startTime) return 'Em breve';
    if (now >= startTime && now < endTime) return 'Ativo';
    return 'Encerrado';
  };

  const isActive = () => {
    const now = new Date().getTime();
    const startTime = new Date(event.start_time).getTime();
    const endTime = new Date(event.end_time).getTime();
    return now >= startTime && now < endTime;
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100 hover:shadow-2xl transition-shadow">
      <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-6 text-white">
        <div className="flex justify-between items-start mb-4">
          <h2 className="text-2xl font-bold">{event.title}</h2>
          <span className={`${getStatusColor()} px-3 py-1 rounded-full text-xs font-semibold`}>
            {getStatusText()}
          </span>
        </div>
        <p className="text-amber-50">{event.description}</p>
      </div>

      <div className="p-6 space-y-4">
        <div className="flex items-center justify-between bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-xl border border-green-200">
          <div className="flex items-center gap-2">
            <Trophy className="text-green-600" size={24} />
            <span className="text-gray-700 font-medium">Prêmio Atual</span>
          </div>
          <span className="text-3xl font-bold text-green-600">
            ${currentPrize.toFixed(2)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2 text-gray-600">
            <DollarSign size={20} className="text-blue-500" />
            <div>
              <p className="text-xs text-gray-500">Preço</p>
              <p className="font-semibold">${event.ticket_price}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-gray-600">
            <Ticket size={20} className="text-purple-500" />
            <div>
              <p className="text-xs text-gray-500">Vendidos</p>
              <p className="font-semibold">{ticketCount}</p>
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Calendar size={16} className="text-gray-400" />
            <span>Início: {formatDate(event.start_time)}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Calendar size={16} className="text-gray-400" />
            <span>Fim: {formatDate(event.end_time)}</span>
          </div>
          <div className="flex items-center gap-2 text-sm font-semibold text-orange-600">
            <Clock size={16} />
            <span>{timeLeft}</span>
          </div>
        </div>

        {isActive() && (
          <button
            onClick={() => onBuyTicket(event)}
            className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white py-3 px-6 rounded-xl font-semibold hover:from-amber-600 hover:to-orange-600 transition-all transform hover:scale-105 shadow-lg"
          >
            Comprar Número da Sorte
          </button>
        )}

        {!isActive() && new Date().getTime() >= new Date(event.end_time).getTime() && event.winner_number && (
          <div className="bg-yellow-50 border-2 border-yellow-300 rounded-xl p-4 text-center">
            <p className="text-sm text-gray-600 mb-1">Número Vencedor</p>
            <p className="text-4xl font-bold text-yellow-600">{event.winner_number}</p>
          </div>
        )}
      </div>
    </div>
  );
}
