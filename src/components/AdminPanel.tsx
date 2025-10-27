import { useState, useEffect } from 'react';
import { Plus, Settings, LogOut, Shuffle, Play, Trash2, Eye, Edit2, DollarSign, CheckCircle, XCircle } from 'lucide-react';
import { supabase, Event } from '../lib/supabase';

interface Ticket {
  id: string;
  ticket_number: number;
  buyer_name: string;
  buyer_phone: string;
  buyer_email: string;
  is_winner: boolean;
  payment_confirmed: boolean;
  created_at: string;
}

interface AdminPanelProps {
  onEventCreated: () => void;
  onLogout: () => void;
}

export default function AdminPanel({ onEventCreated, onLogout }: AdminPanelProps) {
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [editingPrize, setEditingPrize] = useState<string | null>(null);
  const [newPrizeValues, setNewPrizeValues] = useState<{ [key: string]: string }>({});
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    start_time: '',
    end_time: '',
    ticket_price: '10',
    base_prize: '0',
    prize_increment: '10'
  });

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async () => {
    const { data } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false });

    if (data) {
      setEvents(data);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { error } = await supabase.from('events').insert({
        title: formData.title,
        description: formData.description,
        start_time: new Date(formData.start_time).toISOString(),
        end_time: new Date(formData.end_time).toISOString(),
        ticket_price: parseFloat(formData.ticket_price),
        base_prize: parseFloat(formData.base_prize),
        prize_increment: parseFloat(formData.prize_increment),
        status: 'pending'
      });

      if (error) throw error;

      alert('Evento criado com sucesso!');
      setShowForm(false);
      setFormData({
        title: '',
        description: '',
        start_time: '',
        end_time: '',
        ticket_price: '10',
        base_prize: '0',
        prize_increment: '10'
      });
      onEventCreated();
      fetchEvents();
    } catch (error) {
      alert('Erro ao criar evento');
    } finally {
      setLoading(false);
    }
  };

  const handleDrawWinner = async (eventId: string) => {
    if (!confirm('Tem certeza que deseja sortear o vencedor agora?')) {
      return;
    }

    try {
      const { data: tickets } = await supabase
        .from('tickets')
        .select('ticket_number')
        .eq('event_id', eventId)
        .eq('payment_confirmed', true);

      if (!tickets || tickets.length === 0) {
        alert('Não há números confirmados para este evento!');
        return;
      }

      const randomIndex = Math.floor(Math.random() * tickets.length);
      const winnerNumber = tickets[randomIndex].ticket_number;

      const { error: updateEventError } = await supabase
        .from('events')
        .update({
          winner_number: winnerNumber,
          status: 'completed'
        })
        .eq('id', eventId);

      if (updateEventError) throw updateEventError;

      const { error: updateTicketError } = await supabase
        .from('tickets')
        .update({ is_winner: true })
        .eq('event_id', eventId)
        .eq('ticket_number', winnerNumber);

      if (updateTicketError) throw updateTicketError;

      alert(`Número vencedor sorteado: ${winnerNumber}!`);
      fetchEvents();
      onEventCreated();
    } catch (error) {
      alert('Erro ao sortear vencedor');
    }
  };

  const getTodayDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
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

  const canDrawWinner = (event: Event) => {
    const now = new Date().getTime();
    const endTime = new Date(event.end_time).getTime();
    return now >= endTime && !event.winner_number;
  };

  const handleStartEvent = async (eventId: string) => {
    if (!confirm('Iniciar este evento agora?')) return;

    try {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from('events')
        .update({
          start_time: now,
          status: 'active'
        })
        .eq('id', eventId);

      if (error) throw error;

      alert('Evento iniciado com sucesso!');
      fetchEvents();
      onEventCreated();
    } catch (error) {
      alert('Erro ao iniciar evento');
    }
  };

  const handleCancelEvent = async (eventId: string) => {
    if (!confirm('Tem certeza que deseja cancelar este evento? Esta ação não pode ser desfeita!')) return;

    try {
      const { error } = await supabase
        .from('events')
        .update({ status: 'cancelled' })
        .eq('id', eventId);

      if (error) throw error;

      alert('Evento cancelado');
      fetchEvents();
      onEventCreated();
    } catch (error) {
      alert('Erro ao cancelar evento');
    }
  };

  const handleViewTickets = async (eventId: string) => {
    setSelectedEventId(eventId);
    const { data } = await supabase
      .from('tickets')
      .select('*')
      .eq('event_id', eventId)
      .order('ticket_number', { ascending: true });

    if (data) {
      setTickets(data);
    }
  };

  const handleUpdatePrize = async (eventId: string) => {
    const newValue = newPrizeValues[eventId];
    if (!newValue) return;

    try {
      const prizeDiff = parseFloat(newValue);
      if (isNaN(prizeDiff) || prizeDiff < 0) {
        alert('Valor inválido');
        return;
      }

      const event = events.find(e => e.id === eventId);
      if (!event) return;

      const { data: ticketCount } = await supabase
        .from('tickets')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', eventId);

      const count = ticketCount?.length || 0;
      const currentPrize = event.base_prize + (count * event.prize_increment);
      const adjustment = prizeDiff - currentPrize;

      const { error } = await supabase
        .from('events')
        .update({ base_prize: event.base_prize + adjustment })
        .eq('id', eventId);

      if (error) throw error;

      alert('Prêmio atualizado com sucesso!');
      setEditingPrize(null);
      setNewPrizeValues({ ...newPrizeValues, [eventId]: '' });
      fetchEvents();
      onEventCreated();
    } catch (error) {
      alert('Erro ao atualizar prêmio');
    }
  };

  const getEventStatus = (event: Event) => {
    if (event.status === 'cancelled') return 'Cancelado';
    if (event.status === 'completed') return 'Finalizado';
    if (event.status === 'active') return 'Ativo';
    return 'Pendente';
  };

  const isEventActive = (event: Event) => {
    const now = new Date().getTime();
    const start = new Date(event.start_time).getTime();
    const end = new Date(event.end_time).getTime();
    return event.status === 'active' && now >= start && now < end;
  };

  const handleConfirmPayment = async (ticketId: string) => {
    try {
      const { error } = await supabase
        .from('tickets')
        .update({ payment_confirmed: true })
        .eq('id', ticketId);

      if (error) throw error;

      alert('Pagamento confirmado!');
      if (selectedEventId) {
        handleViewTickets(selectedEventId);
      }
    } catch (error) {
      alert('Erro ao confirmar pagamento');
    }
  };

  const handleUnconfirmPayment = async (ticketId: string) => {
    if (!confirm('Deseja remover a confirmação deste pagamento?')) return;

    try {
      const { error } = await supabase
        .from('tickets')
        .update({ payment_confirmed: false })
        .eq('id', ticketId);

      if (error) throw error;

      alert('Confirmação removida');
      if (selectedEventId) {
        handleViewTickets(selectedEventId);
      }
    } catch (error) {
      alert('Erro ao remover confirmação');
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Settings className="text-gray-700" size={24} />
          <h2 className="text-2xl font-bold text-gray-800">Painel Admin</h2>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center gap-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white px-4 py-2 rounded-xl hover:from-blue-600 hover:to-blue-700 transition-all transform hover:scale-105 shadow-md"
          >
            <Plus size={20} />
            Novo Evento
          </button>
          <button
            onClick={onLogout}
            className="flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-xl hover:bg-red-600 transition-all transform hover:scale-105 shadow-md"
          >
            <LogOut size={20} />
            Sair
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-4 bg-gray-50 p-6 rounded-xl">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Título do Evento *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Ex: Sorteio da Tarde"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Descrição
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="Descreva o evento"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Início do Evento *
              </label>
              <input
                type="datetime-local"
                required
                value={formData.start_time}
                onChange={(e) => setFormData({ ...formData, start_time: e.target.value })}
                min={getTodayDateTime()}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fim do Evento *
              </label>
              <input
                type="datetime-local"
                required
                value={formData.end_time}
                onChange={(e) => setFormData({ ...formData, end_time: e.target.value })}
                min={formData.start_time || getTodayDateTime()}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Preço do Número ($) *
              </label>
              <input
                type="number"
                required
                step="0.01"
                min="0.01"
                value={formData.ticket_price}
                onChange={(e) => setFormData({ ...formData, ticket_price: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Prêmio Base ($) *
              </label>
              <input
                type="number"
                required
                step="0.01"
                min="0"
                value={formData.base_prize}
                onChange={(e) => setFormData({ ...formData, base_prize: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Incremento por venda ($) *
              </label>
              <input
                type="number"
                required
                step="0.01"
                min="0.01"
                value={formData.prize_increment}
                onChange={(e) => setFormData({ ...formData, prize_increment: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-gray-700">
            <p className="font-semibold mb-2">Como funciona:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Prêmio Base: valor inicial do prêmio</li>
              <li>Incremento: quanto o prêmio aumenta a cada número vendido</li>
              <li>Exemplo: Base $0 + Incremento $10 = após 10 vendas o prêmio será $100</li>
            </ul>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-green-600 hover:to-green-700 transition-all transform hover:scale-105 shadow-lg disabled:opacity-50"
            >
              {loading ? 'Criando...' : 'Criar Evento'}
            </button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-xl font-semibold hover:bg-gray-50 transition"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      <div className="mt-8">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Eventos</h3>
        <div className="space-y-4">
          {events.length === 0 ? (
            <p className="text-gray-500 text-center py-8">Nenhum evento criado ainda</p>
          ) : (
            events.map((event) => {
              const ticketCountForEvent = tickets.filter(t => t.id === event.id).length;
              const currentPrize = event.base_prize + (ticketCountForEvent * event.prize_increment);

              return (
                <div
                  key={event.id}
                  className={`rounded-xl p-4 border-2 ${
                    isEventActive(event)
                      ? 'bg-green-50 border-green-300'
                      : event.status === 'cancelled'
                      ? 'bg-red-50 border-red-300'
                      : 'bg-gray-50 border-gray-200'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-gray-800">{event.title}</h4>
                        <span className={`text-xs px-2 py-1 rounded-full font-semibold ${
                          isEventActive(event)
                            ? 'bg-green-200 text-green-800'
                            : event.status === 'cancelled'
                            ? 'bg-red-200 text-red-800'
                            : event.status === 'completed'
                            ? 'bg-blue-200 text-blue-800'
                            : 'bg-gray-200 text-gray-800'
                        }`}>
                          {getEventStatus(event)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{event.description}</p>
                    </div>
                    {event.winner_number && (
                      <div className="bg-yellow-100 border border-yellow-300 rounded-lg px-3 py-1">
                        <p className="text-xs text-gray-600">Vencedor</p>
                        <p className="text-xl font-bold text-yellow-600">{event.winner_number}</p>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-sm text-gray-600 mb-3">
                    <div>Início: {formatDate(event.start_time)}</div>
                    <div>Fim: {formatDate(event.end_time)}</div>
                    <div>Preço: ${event.ticket_price}</div>
                    <div>Incremento: ${event.prize_increment}</div>
                  </div>

                  {editingPrize === event.id ? (
                    <div className="bg-white rounded-lg p-3 mb-3 border border-blue-300">
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Novo Valor do Prêmio
                      </label>
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={newPrizeValues[event.id] || ''}
                            onChange={(e) => setNewPrizeValues({ ...newPrizeValues, [event.id]: e.target.value })}
                            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                            placeholder="0.00"
                          />
                        </div>
                        <button
                          onClick={() => handleUpdatePrize(event.id)}
                          className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition font-semibold"
                        >
                          Salvar
                        </button>
                        <button
                          onClick={() => {
                            setEditingPrize(null);
                            setNewPrizeValues({ ...newPrizeValues, [event.id]: '' });
                          }}
                          className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition font-semibold"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg p-3 mb-3 border border-green-200">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-700 font-medium">Prêmio Atual:</span>
                        <span className="text-2xl font-bold text-green-600">${currentPrize.toFixed(2)}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {event.status === 'pending' && (
                      <button
                        onClick={() => handleStartEvent(event.id)}
                        className="flex items-center gap-1 bg-green-500 text-white px-3 py-2 rounded-lg hover:bg-green-600 transition text-sm font-semibold"
                      >
                        <Play size={16} />
                        Iniciar Agora
                      </button>
                    )}

                    <button
                      onClick={() => handleViewTickets(event.id)}
                      className="flex items-center gap-1 bg-blue-500 text-white px-3 py-2 rounded-lg hover:bg-blue-600 transition text-sm font-semibold"
                    >
                      <Eye size={16} />
                      Ver Números
                    </button>

                    {(event.status === 'active' || event.status === 'pending') && !event.winner_number && (
                      <>
                        <button
                          onClick={() => {
                            setEditingPrize(event.id);
                            setNewPrizeValues({ ...newPrizeValues, [event.id]: currentPrize.toString() });
                          }}
                          className="flex items-center gap-1 bg-purple-500 text-white px-3 py-2 rounded-lg hover:bg-purple-600 transition text-sm font-semibold"
                        >
                          <Edit2 size={16} />
                          Editar Prêmio
                        </button>

                        <button
                          onClick={() => handleCancelEvent(event.id)}
                          className="flex items-center gap-1 bg-red-500 text-white px-3 py-2 rounded-lg hover:bg-red-600 transition text-sm font-semibold"
                        >
                          <Trash2 size={16} />
                          Cancelar
                        </button>
                      </>
                    )}

                    {canDrawWinner(event) && (
                      <button
                        onClick={() => handleDrawWinner(event.id)}
                        className="flex items-center gap-1 bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-3 py-2 rounded-lg hover:from-yellow-600 hover:to-orange-600 transition text-sm font-semibold"
                      >
                        <Shuffle size={16} />
                        Sortear Vencedor
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {selectedEventId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-gray-800">Números Comprados</h3>
              <button
                onClick={() => {
                  setSelectedEventId(null);
                  setTickets([]);
                }}
                className="text-gray-500 hover:text-gray-700 text-2xl"
              >
                ×
              </button>
            </div>

            {tickets.length === 0 ? (
              <p className="text-center text-gray-500 py-8">Nenhum número vendido ainda</p>
            ) : (
              <div className="space-y-2">
                {tickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className={`p-4 rounded-lg border ${
                      ticket.is_winner
                        ? 'bg-yellow-50 border-yellow-300'
                        : ticket.payment_confirmed
                        ? 'bg-green-50 border-green-300'
                        : 'bg-orange-50 border-orange-300'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <p className="font-bold text-xl text-gray-800">
                            #{ticket.ticket_number}
                          </p>
                          {ticket.payment_confirmed ? (
                            <span className="bg-green-200 text-green-800 px-2 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                              <CheckCircle size={12} />
                              Confirmado
                            </span>
                          ) : (
                            <span className="bg-orange-200 text-orange-800 px-2 py-1 rounded-full text-xs font-semibold flex items-center gap-1">
                              <XCircle size={12} />
                              Pendente
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-700 font-semibold">{ticket.buyer_name}</p>
                        <p className="text-sm text-gray-600">{ticket.buyer_email}</p>
                        <p className="text-sm text-gray-600">{ticket.buyer_phone || 'Sem telefone'}</p>
                      </div>

                      <div className="flex flex-col gap-2">
                        {ticket.is_winner && (
                          <div className="bg-yellow-400 text-yellow-900 px-3 py-2 rounded-lg font-bold text-sm text-center">
                            VENCEDOR
                          </div>
                        )}

                        {!ticket.is_winner && (
                          ticket.payment_confirmed ? (
                            <button
                              onClick={() => handleUnconfirmPayment(ticket.id)}
                              className="flex items-center gap-1 bg-red-500 text-white px-3 py-2 rounded-lg hover:bg-red-600 transition text-sm font-semibold whitespace-nowrap"
                            >
                              <XCircle size={16} />
                              Remover
                            </button>
                          ) : (
                            <button
                              onClick={() => handleConfirmPayment(ticket.id)}
                              className="flex items-center gap-1 bg-green-500 text-white px-3 py-2 rounded-lg hover:bg-green-600 transition text-sm font-semibold whitespace-nowrap"
                            >
                              <CheckCircle size={16} />
                              Confirmar
                            </button>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
