import { useState, useEffect } from 'react';
import { Sparkles, Trophy } from 'lucide-react';
import { supabase, Event } from './lib/supabase';
import EventCard from './components/EventCard';
import PurchaseModal from './components/PurchaseModal';
import AdminPanel from './components/AdminPanel';
import LoginForm from './components/LoginForm';

export default function App() {
  const [events, setEvents] = useState<Event[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    fetchEvents();
    checkAuthStatus();

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      setIsAuthenticated(!!session);
      if (!session) {
        setShowAdmin(false);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const checkAuthStatus = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    setIsAuthenticated(!!session);
    setCheckingAuth(false);
  };

  const fetchEvents = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('start_time', { ascending: true });

    if (!error && data) {
      setEvents(data);
    }
    setLoading(false);
  };

  const handleBuyTicket = (event: Event) => {
    setSelectedEvent(event);
  };

  const handlePurchaseSuccess = () => {
    fetchEvents();
  };

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    setShowAdmin(true);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    setShowAdmin(false);
  };

  const handleAdminClick = () => {
    if (isAuthenticated) {
      setShowAdmin(!showAdmin);
    } else {
      setShowAdmin(true);
    }
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50">
      <header className="bg-white shadow-md border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-r from-amber-500 to-orange-500 p-3 rounded-xl shadow-lg">
                <Trophy className="text-white" size={32} />
              </div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-600 to-orange-600 bg-clip-text text-transparent">
                  Números da Sorte
                </h1>
                <p className="text-gray-600 text-sm">Compre seu número e concorra a prêmios incríveis!</p>
              </div>
            </div>
            <button
              onClick={handleAdminClick}
              className="flex items-center gap-2 bg-gray-800 text-white px-4 py-2 rounded-xl hover:bg-gray-900 transition-all transform hover:scale-105 shadow-md"
            >
              <Sparkles size={20} />
              {showAdmin && isAuthenticated ? 'Ver Eventos' : 'Admin'}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {showAdmin ? (
          isAuthenticated ? (
            <AdminPanel onEventCreated={fetchEvents} onLogout={handleLogout} />
          ) : (
            <LoginForm onLoginSuccess={handleLoginSuccess} />
          )
        ) : (
          <>
            {loading ? (
              <div className="flex items-center justify-center py-20">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-amber-500"></div>
              </div>
            ) : events.length === 0 ? (
              <div className="text-center py-20">
                <Trophy className="mx-auto text-gray-400 mb-4" size={64} />
                <h2 className="text-2xl font-bold text-gray-600 mb-2">Nenhum evento disponível</h2>
                <p className="text-gray-500">Novos eventos em breve!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    onBuyTicket={handleBuyTicket}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <footer className="bg-white border-t border-gray-200 mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-gray-600">
            <p className="font-semibold mb-2">Como funciona?</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
              <div className="bg-amber-50 p-4 rounded-xl border border-amber-200">
                <p className="font-semibold text-amber-900 mb-1">1. Escolha seu número</p>
                <p className="text-sm text-gray-700">Selecione um número da sorte disponível</p>
              </div>
              <div className="bg-orange-50 p-4 rounded-xl border border-orange-200">
                <p className="font-semibold text-orange-900 mb-1">2. Prêmio cresce</p>
                <p className="text-sm text-gray-700">A cada venda o prêmio aumenta automaticamente</p>
              </div>
              <div className="bg-green-50 p-4 rounded-xl border border-green-200">
                <p className="font-semibold text-green-900 mb-1">3. Sorteio ao final</p>
                <p className="text-sm text-gray-700">Quando o evento terminar, sortearemos o vencedor</p>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {selectedEvent && (
        <PurchaseModal
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
          onSuccess={handlePurchaseSuccess}
        />
      )}
    </div>
  );
}
