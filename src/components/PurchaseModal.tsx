import { useState, useEffect } from 'react';
import { X, Ticket, Loader2, Copy, CheckCircle } from 'lucide-react';
import { Event, supabase } from '../lib/supabase';

interface PurchaseModalProps {
  event: Event;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PurchaseModal({ event, onClose, onSuccess }: PurchaseModalProps) {
  const [availableNumbers, setAvailableNumbers] = useState<number[]>([]);
  const [selectedNumber, setSelectedNumber] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingNumbers, setLoadingNumbers] = useState(true);
  const [copied, setCopied] = useState(false);
  const [purchaseComplete, setPurchaseComplete] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: ''
  });

  const pixKey = 'winiciusrodriguestk@gmail.com';

  useEffect(() => {
    fetchAvailableNumbers();
  }, [event.id]);

  const fetchAvailableNumbers = async () => {
    setLoadingNumbers(true);
    const { data: tickets } = await supabase
      .from('tickets')
      .select('ticket_number')
      .eq('event_id', event.id);

    const takenNumbers = tickets?.map(t => t.ticket_number) || [];
    const available = Array.from({ length: 100 }, (_, i) => i + 1)
      .filter(num => !takenNumbers.includes(num));

    setAvailableNumbers(available);
    setLoadingNumbers(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedNumber || !formData.name || !formData.email) {
      alert('Por favor, preencha todos os campos obrigatórios');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from('tickets')
        .insert({
          event_id: event.id,
          ticket_number: selectedNumber,
          buyer_name: formData.name,
          buyer_email: formData.email,
          buyer_phone: formData.phone
        });

      if (error) throw error;

      setPurchaseComplete(true);
      onSuccess();
    } catch (error: any) {
      if (error.code === '23505') {
        alert('Este número já foi vendido. Por favor, escolha outro.');
        fetchAvailableNumbers();
      } else {
        alert('Erro ao comprar número. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(pixKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (purchaseComplete) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl">
          <div className="bg-gradient-to-r from-green-500 to-emerald-500 text-white p-6 rounded-t-2xl">
            <div className="flex items-center justify-center mb-4">
              <CheckCircle size={64} />
            </div>
            <h2 className="text-2xl font-bold text-center">Número Reservado!</h2>
          </div>

          <div className="p-6 space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-center">
              <p className="text-sm text-gray-600 mb-2">Seu número da sorte</p>
              <p className="text-4xl font-bold text-green-600">{selectedNumber}</p>
            </div>

            <div className="bg-blue-50 border-2 border-blue-300 rounded-xl p-4">
              <h3 className="font-bold text-gray-800 mb-3 text-center">Finalize o Pagamento via PIX</h3>

              <div className="bg-white rounded-lg p-3 mb-3">
                <p className="text-xs text-gray-600 mb-1">Chave PIX (Email)</p>
                <div className="flex items-center gap-2">
                  <p className="font-mono font-semibold text-gray-800 flex-1">{pixKey}</p>
                  <button
                    onClick={copyToClipboard}
                    className="flex items-center gap-1 bg-blue-500 text-white px-3 py-2 rounded-lg hover:bg-blue-600 transition text-sm"
                  >
                    {copied ? <CheckCircle size={16} /> : <Copy size={16} />}
                    {copied ? 'Copiado!' : 'Copiar'}
                  </button>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-3">
                <p className="text-sm font-semibold text-gray-800 mb-1">Valor a pagar:</p>
                <p className="text-2xl font-bold text-yellow-600">${event.ticket_price}</p>
              </div>

              <div className="bg-orange-50 border border-orange-200 rounded-lg p-3">
                <p className="text-xs text-orange-800 font-semibold mb-2">IMPORTANTE:</p>
                <ul className="text-xs text-gray-700 space-y-1">
                  <li>• Seu número está reservado mas ainda não confirmado</li>
                  <li>• Faça o pagamento via PIX usando a chave acima</li>
                  <li>• O admin irá confirmar seu número após receber o pagamento</li>
                  <li>• Somente números confirmados participam do sorteio</li>
                </ul>
              </div>
            </div>

            <button
              onClick={onClose}
              className="w-full bg-gradient-to-r from-blue-500 to-blue-600 text-white py-3 px-6 rounded-xl font-semibold hover:from-blue-600 hover:to-blue-700 transition-all"
            >
              Entendi, vou fazer o pagamento
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        <div className="sticky top-0 bg-gradient-to-r from-amber-500 to-orange-500 text-white p-6 flex justify-between items-center">
          <h2 className="text-2xl font-bold">Comprar Número da Sorte</h2>
          <button
            onClick={onClose}
            className="hover:bg-white hover:bg-opacity-20 p-2 rounded-full transition"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
            <h3 className="font-semibold text-gray-800 mb-2">{event.title}</h3>
            <p className="text-2xl font-bold text-amber-600">
              Preço: ${event.ticket_price}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Escolha seu número da sorte
            </label>
            {loadingNumbers ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="animate-spin text-amber-500" size={32} />
              </div>
            ) : availableNumbers.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                Todos os números foram vendidos
              </div>
            ) : (
              <div className="grid grid-cols-10 gap-2 max-h-64 overflow-y-auto p-2 bg-gray-50 rounded-xl">
                {availableNumbers.map(num => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setSelectedNumber(num)}
                    className={`aspect-square flex items-center justify-center rounded-lg font-semibold transition-all transform hover:scale-110 ${
                      selectedNumber === num
                        ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-lg scale-110'
                        : 'bg-white text-gray-700 hover:bg-amber-100 border border-gray-200'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            )}
          </div>

          {selectedNumber && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-center gap-3">
              <Ticket className="text-green-600" size={24} />
              <div>
                <p className="text-sm text-gray-600">Número selecionado</p>
                <p className="text-2xl font-bold text-green-600">{selectedNumber}</p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nome completo *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                placeholder="Seu nome"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email *
              </label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Telefone
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-amber-500 focus:border-transparent"
                placeholder="(00) 00000-0000"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !selectedNumber || availableNumbers.length === 0}
            className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white py-4 px-6 rounded-xl font-semibold hover:from-amber-600 hover:to-orange-600 transition-all transform hover:scale-105 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="animate-spin" size={20} />
                Processando...
              </>
            ) : (
              `Confirmar Compra - $${event.ticket_price}`
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
