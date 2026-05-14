import { QrCode } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Truck, MapPin, Package, CheckCircle, Clock, Navigation, 
  AlertTriangle, X, Send 
} from 'lucide-react';
import axios from 'axios';
import Navbar from '../components/Navbar';
import { useNavigate } from 'react-router-dom';

const GOLD_PRIMARY = '#AA9766';
const GOLD_DARK = '#8A7A52';
const GOLD_BG = '#F8F5EB';
const RED_ALERT = '#dc2626';
const RED_HOVER = '#b91c1c';

const ChauffeurDashboard = ({ onLogout, user }) => {
  const [driverStats, setDriverStats] = useState({
    assignedTruck: null,
    todayDeliveries: 0,
    completedDeliveries: 0,
    pendingDeliveries: 0
  });
  const [deliveries, setDeliveries] = useState([]);
  const [error, setError] = useState('');
  const [showBreakdownModal, setShowBreakdownModal] = useState(false);
  const [breakdownMessage, setBreakdownMessage] = useState('');
  const [isSubmittingBreakdown, setIsSubmittingBreakdown] = useState(false);
  const [breakdownSuccess, setBreakdownSuccess] = useState('');
  const token = localStorage.getItem('token');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDriverData = async () => {
      try {
        const res = await axios.get('http://localhost/OptiTruck/backend/controllers/chauffeurDashboard/driver_dashboard.php', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.data.error) throw new Error(res.data.error);
        if (!res.data.stats) throw new Error('Donnees statistiques manquantes');
        setDriverStats({
          assignedTruck: res.data.stats.assignedTruck || null,
          todayDeliveries: res.data.stats.todayDeliveries || 0,
          completedDeliveries: res.data.stats.completedDeliveries || 0,
          pendingDeliveries: res.data.stats.pendingDeliveries || 0
        });
        setDeliveries(res.data.deliveries || []);
        setError('');
      } catch (error) {
        if (error.response) {
          if (error.response.status === 401) setError('Session expiree. Veuillez vous reconnecter.');
          else if (error.response.status === 403) setError('Acces non autorise');
          else setError('Erreur serveur: ' + (error.response.data?.error || error.message));
        } else {
          setError('Erreur reseau: ' + error.message);
        }
        setDriverStats({ assignedTruck: null, todayDeliveries: 0, completedDeliveries: 0, pendingDeliveries: 0 });
        setDeliveries([]);
      }
    };
    if (token) fetchDriverData();
    else setError('Aucun token disponible');
  }, [token]);

  const handleMarkDelivered = async (deliveryId) => {
    try {
      await axios.post(
        'http://localhost/OptiTruck/backend/controllers/chauffeurDashboard/mark_delivered.php',
        { livraisonId: deliveryId, chauffeurId: user.id },
        { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
      );
      setDeliveries(deliveries.map(d => d.id === deliveryId ? { ...d, status: 'completed' } : d));
      setDriverStats(prev => ({
        ...prev,
        completedDeliveries: prev.completedDeliveries + 1,
        pendingDeliveries: Math.max(0, prev.pendingDeliveries - 1)
      }));
    } catch (err) {
      setError('Echec de la mise a jour: ' + (err.response?.data?.error || err.message));
    }
  };

  const handleReportBreakdown = async () => {
    if (!breakdownMessage.trim()) { setError('Veuillez decrire le probleme rencontre'); return; }
    setIsSubmittingBreakdown(true);
    setError('');
    try {
      const response = await axios.post(
        'http://localhost/OptiTruck/backend/controllers/chauffeurDashboard/report_breakdown.php',
        { message: breakdownMessage.trim() },
        { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } }
      );
      if (response.data.success) {
        setBreakdownSuccess("Panne signalee avec succes ! L'administrateur a ete notifie.");
        setBreakdownMessage('');
        setShowBreakdownModal(false);
        setTimeout(() => setBreakdownSuccess(''), 5000);
      }
    } catch (err) {
      setError('Echec du signalement: ' + (err.response?.data?.error || err.message));
    } finally {
      setIsSubmittingBreakdown(false);
    }
  };

  const statCards = [
    { title: "Livraisons du jour", value: driverStats.todayDeliveries, icon: Package, color: GOLD_PRIMARY },
    { title: 'Completees', value: driverStats.completedDeliveries, icon: CheckCircle, color: GOLD_PRIMARY },
    { title: 'En attente', value: driverStats.pendingDeliveries, icon: Clock, color: GOLD_PRIMARY }
  ];

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" style={{ background: GOLD_BG, minHeight: '100vh' }}>
        
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div style={{ width: 4, height: 32, background: GOLD_PRIMARY, borderRadius: 2 }} />
              <h1 className="text-3xl font-bold" style={{ color: GOLD_DARK }}>Tableau de bord chauffeur</h1>
            </div>
            <p className="mt-1" style={{ color: GOLD_PRIMARY }}>Bienvenue, voici vos livraisons du jour.</p>
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowBreakdownModal(true)}
              className="flex items-center space-x-2 px-4 py-2 rounded-lg transition-all shadow-md hover:shadow-lg"
              style={{ background: RED_ALERT, color: '#fff' }}
              onMouseEnter={(e) => e.currentTarget.style.background = RED_HOVER}
              onMouseLeave={(e) => e.currentTarget.style.background = RED_ALERT}
            >
              <AlertTriangle className="w-4 h-4" />
              <span>Signaler une panne</span>
            </button>
            <button
              onClick={() => navigate('/qr-scanner')}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-white font-medium shadow-md"
              style={{ background: GOLD_PRIMARY }}
            >
              <QrCode className="w-5 h-5" />
              Scanner QR
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-lg" style={{ background: '#fff5f5', border: '1px solid #fecaca', color: GOLD_DARK }}>
            {error}
          </div>
        )}

        {breakdownSuccess && (
          <div className="mb-6 p-4 rounded-lg" style={{ background: GOLD_BG, border: `1px solid ${GOLD_PRIMARY}`, color: GOLD_DARK }}>
            {breakdownSuccess}
          </div>
        )}

        {driverStats.assignedTruck && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="rounded-xl shadow-sm border p-6 mb-8"
            style={{ background: '#fff', borderColor: '#E8E0CC' }}
          >
            <div className="flex items-center gap-4">
              <div className="rounded-full p-2" style={{ background: GOLD_BG }}>
                <Truck className="w-6 h-6" style={{ color: GOLD_PRIMARY }} />
              </div>
              <div>
                <h2 className="text-sm font-semibold" style={{ color: GOLD_PRIMARY }}>Camion assigne</h2>
                <p className="text-lg font-bold" style={{ color: '#2c2b26' }}>{driverStats?.assignedTruck?.code ?? "Aucun camion assigne"}</p>
                <p className="text-sm" style={{ color: GOLD_PRIMARY }}>Capacite: {driverStats?.assignedTruck?.capacite ?? 0} unites</p>
              </div>
            </div>
          </motion.div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {statCards.map((card, index) => {
            const Icon = card.icon;
            return (
              <motion.div key={card.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }} className="rounded-xl shadow-sm border p-6"
                style={{ background: '#fff', borderColor: '#E8E0CC' }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium" style={{ color: GOLD_PRIMARY }}>{card.title}</p>
                    <p className="text-3xl font-bold mt-2" style={{ color: GOLD_DARK }}>{card.value}</p>
                  </div>
                  <div className="p-3 rounded-lg" style={{ background: GOLD_BG }}>
                    <Icon className="w-6 h-6" style={{ color: card.color }} />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-xl shadow-sm border" style={{ background: '#fff', borderColor: '#E8E0CC' }}
        >
          <div className="p-6 border-b" style={{ borderColor: '#E8E0CC' }}>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h2 className="text-xl font-bold" style={{ color: GOLD_DARK }}>Livraisons du jour</h2>
              <button onClick={() => navigate('/routes')}
                className="flex items-center space-x-2 px-4 py-2 rounded-lg transition-all shadow-md hover:shadow-lg"
                style={{ background: GOLD_PRIMARY, color: '#fff' }}
              >
                <Navigation className="w-4 h-4" />
                <span>Voir les trajets</span>
              </button>
            </div>
          </div>
          <div className="divide-y" style={{ borderColor: '#E8E0CC' }}>
            {deliveries.length > 0 ? (
              deliveries.map((delivery) => (
                <div key={delivery.id} className="p-6" style={{ borderColor: '#E8E0CC' }}>
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-3 mb-2">
                        <h3 className="font-semibold" style={{ color: GOLD_DARK }}>Commande #{delivery.orderNumber}</h3>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${delivery.status === 'completed' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'}`}
                          style={delivery.status === 'pending' ? { background: GOLD_BG, color: GOLD_DARK } : {}}>
                          {delivery.status === 'completed' ? 'Livree' : 'En attente'}
                        </span>
                      </div>
                      <p className="font-medium" style={{ color: '#2c2b26' }}>{delivery.customerName}</p>
                      <div className="flex flex-wrap items-center gap-4 mt-2 text-sm" style={{ color: GOLD_PRIMARY }}>
                        <div className="flex items-center space-x-1"><MapPin className="w-4 h-4" /><span>{delivery.address}</span></div>
                        <div className="flex items-center space-x-1"><Clock className="w-4 h-4" /><span>{delivery.deliveryTime}</span></div>
                        <div className="flex items-center space-x-1"><Package className="w-4 h-4" /><span>{delivery.items} article(s)</span></div>
                      </div>
                    </div>
                    {delivery.status === 'pending' && (
                      <button onClick={() => handleMarkDelivered(delivery.id)}
                        className="px-4 py-2 rounded-lg transition-all shadow-sm hover:shadow-md"
                        style={{ background: GOLD_PRIMARY, color: '#fff' }}
                      >
                        Marquer comme livree
                      </button>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-6 text-center" style={{ color: GOLD_PRIMARY }}>
                {error ? 'Erreur de chargement' : "Aucune livraison prevue aujourd'hui"}
              </div>
            )}
          </div>
        </motion.div>
      </div>

      {showBreakdownModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="rounded-lg p-6 max-w-md w-full mx-4"
            style={{ background: '#fff', border: '1px solid #E8E0CC' }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center" style={{ color: GOLD_DARK }}>
                <AlertTriangle className="w-5 h-5 mr-2" style={{ color: RED_ALERT }} />
                Signaler une panne
              </h3>
              <button onClick={() => { setShowBreakdownModal(false); setBreakdownMessage(''); setError(''); }}
                className="transition-colors hover:opacity-70" style={{ color: GOLD_PRIMARY }}>
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="mb-4">
              <label className="block text-sm font-medium mb-2" style={{ color: GOLD_PRIMARY }}>
                Decrivez le probleme rencontre
              </label>
              <textarea value={breakdownMessage} onChange={(e) => setBreakdownMessage(e.target.value)}
                rows={4} className="w-full px-3 py-2 border rounded-md focus:outline-none transition-all"
                style={{ borderColor: '#E8E0CC', background: GOLD_BG }}
                placeholder="Ex: Probleme moteur, pneu creve, probleme de frein..."
                disabled={isSubmittingBreakdown}
              />
            </div>
            {error && <div className="mb-4 p-3 text-sm rounded" style={{ background: '#fff5f5', color: GOLD_DARK }}>{error}</div>}
            <div className="flex space-x-3">
              <button onClick={() => { setShowBreakdownModal(false); setBreakdownMessage(''); setError(''); }}
                className="flex-1 px-4 py-2 border rounded-md transition-colors hover:bg-gray-50"
                style={{ borderColor: '#E8E0CC', color: GOLD_PRIMARY }} disabled={isSubmittingBreakdown}>
                Annuler
              </button>
              <button onClick={handleReportBreakdown}
                disabled={isSubmittingBreakdown || !breakdownMessage.trim()}
                className="flex-1 px-4 py-2 rounded-md transition-all shadow-sm hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                style={{ background: RED_ALERT, color: '#fff' }}
                onMouseEnter={(e) => e.currentTarget.style.background = RED_HOVER}
                onMouseLeave={(e) => e.currentTarget.style.background = RED_ALERT}
              >
                {isSubmittingBreakdown ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                ) : (
                  <><Send className="w-4 h-4 mr-2" />Signaler</>
                )}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
};

export default ChauffeurDashboard;
