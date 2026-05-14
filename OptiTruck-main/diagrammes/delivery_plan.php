import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Truck, Calendar as CalendarIcon, RefreshCcw, Check, AlertCircle, 
  TrendingUp, MapPin, Layers, Users, Loader2, Clock, DollarSign,
  Target, Fuel, Leaf, Award, Route, Package, AlertTriangle,
  BarChart3, PieChart, Activity, Settings, Info, Star, Zap
} from 'lucide-react';
import Navbar from '../components/Navbar';

const DeliveryPlanning = ({ onLogout }) => {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const [selectedDate, setSelectedDate] = useState(new Date());
  const [plan, setPlan] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [atelier, setAtelier] = useState(null);
  const [camionsDispo, setCamionsDispo] = useState([]);
  const [stocksDispo, setStocksDispo] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [planGenerated, setPlanGenerated] = useState(false);
  const [saving, setSaving] = useState(false);
  const [rawData, setRawData] = useState(null);
  const [activeTab, setActiveTab] = useState('planning');

  // Fetch camions and stocks
  useEffect(() => {
    axios.get('http://localhost/OptiTruck/backend/controllers/camions.php', { 
      headers: { Authorization: `Bearer ${token}` } 
    })
    .then(res => res.data.success && setCamionsDispo(res.data.camions))
    .catch(console.error);

    axios.get('http://localhost/OptiTruck/backend/controllers/PlanningStock.php', { 
      headers: { Authorization: `Bearer ${token}` } 
    })
    .then(res => res.data.success && setStocksDispo(res.data.stocks))
    .catch(console.error);
  }, [token]);

  const fetchPlanification = async () => {
    setLoading(true);
    setPlan([]);
    setStatistics(null);
    setAtelier(null);
    setPlanGenerated(false);
    setMessage(null);
    setRawData(null);

    try {
      const response = await axios.get(
        'http://localhost/OptiTruck/backend/controllers/delivery_plan.php',
        {
          headers: { Authorization: `Bearer ${token}` },
          params: { date: selectedDate.toISOString().split('T')[0] }
        }
      );

      setRawData(response.data);

      if (response.data.success) {
        const { planification } = response.data;
        setPlan(planification.livraisons || []);
        setStatistics(planification.statistiques);
        setAtelier(planification.atelier);
        setMessage(response.data.message);
        setPlanGenerated(true);
      } else {
        setMessage(response.data.message);
      }
    } catch (error) {
      console.error('Erreur planification:', error);
      setMessage('Erreur lors de la récupération des données.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (index, field, value) => {
    setPlan(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const confirmPlan = async () => {
    if (!planGenerated || plan.length === 0) {
      setMessage("Aucun plan généré à sauvegarder.");
      return;
    }
    setSaving(true);
    try {
      const res = await axios.post(
        'http://localhost/OptiTruck/backend/controllers/save_delivery_plan.php',
        { date: selectedDate.toISOString().split('T')[0], plans: plan },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessage(res.data.success ? '✅ Plan confirmé et enregistré !' : res.data.message);
      if (res.data.success) { 
        setPlan([]);
        setPlanGenerated(false);
        setRawData(null);
        setStatistics(null);
      }
    } catch {
      setMessage('Erreur lors de la sauvegarde des données.');
    } finally {
      setSaving(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return 'text-green-600 bg-green-100';
    if (score >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-red-600 bg-red-100';
  };

  const getPriorityColor = (priorite) => {
    switch(priorite) {
      case 'haute': return 'text-red-600 bg-red-100';
      case 'moyenne': return 'text-yellow-600 bg-yellow-100';
      default: return 'text-green-600 bg-green-100';
    }
  };

  const formatCurrency = (amount) => `${amount?.toFixed(2)} MAD`;
  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h${mins.toString().padStart(2, '0')}`;
  };

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto bg-white rounded-lg shadow-md p-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 gap-4">
          <h1 className="text-3xl font-extrabold flex items-center gap-3 text-indigo-700">
            <Truck size={32} /> Planification Intelligente
          </h1>
          <div className="flex items-center gap-3 flex-wrap">
            <label className="flex items-center gap-2 font-semibold text-gray-700">
              <CalendarIcon size={20} />
              <span>Date :</span>
              <input
                type="date"
                value={selectedDate.toISOString().split('T')[0]}
                onChange={e => setSelectedDate(new Date(e.target.value))}
                className="border border-gray-300 rounded px-3 py-2"
              />
            </label>
            <button 
              onClick={fetchPlanification} 
              disabled={loading || saving}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded font-medium disabled:opacity-50"
            >
              {loading ? <><Loader2 className="animate-spin" size={20} /> Génération...</> :
                <>Générer le plan <RefreshCcw size={18} /></>}
            </button>
          </div>
        </div>

        {/* Message */}
        {message && (
          <div className={`mb-6 p-4 rounded flex items-center gap-3 ${
            message.startsWith('✅') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}>
            <AlertCircle size={22} />
            <p className="text-sm font-medium">{message}</p>
          </div>
        )}

        {/* Navigation Tabs */}
        {planGenerated && (
          <div className="mb-6 border-b border-gray-200">
            <nav className="flex space-x-8">
              {[
                { id: 'planning', label: 'Planification', icon: Route },
                { id: 'stats', label: 'Statistiques', icon: BarChart3 },
                { id: 'drivers', label: 'Chauffeurs', icon: Users },
                { id: 'environment', label: 'Impact Environnemental', icon: Leaf },
                { id: 'recommendations', label: 'Recommandations', icon: Target }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id 
                      ? 'border-indigo-500 text-indigo-600' 
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <tab.icon size={16} />
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>
        )}

        {/* Confirm Button */}
        {planGenerated && plan.length > 0 && (
          <div className="mb-8">
            <button 
              onClick={confirmPlan} 
              disabled={saving}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded font-medium disabled:opacity-50"
            >
              {saving ? <><Loader2 className="animate-spin" size={20} /> Enregistrement...</> :
                <>Confirmer le plan <Check size={20} /></>}
            </button>
          </div>
        )}

        {/* Atelier Info */}
        {atelier && (
          <div className="mb-8 p-5 bg-indigo-50 border border-indigo-200 rounded-md">
            <div className="flex items-center gap-3 text-indigo-800">
              <MapPin size={24} />
              <div>
                <h3 className="font-semibold">{atelier.nom}</h3>
                <p className="text-sm">Latitude: {atelier.latitude.toFixed(6)}, Longitude: {atelier.longitude.toFixed(6)}</p>
              </div>
            </div>
          </div>
        )}

        {/* Planning Info */}
        {planGenerated && rawData?.planification && (
          <div className="mb-8 p-4 bg-blue-50 border border-blue-200 rounded">
            <h3 className="text-blue-700 font-semibold mb-3 flex items-center gap-2">
              <Info size={20} />
              Informations de planification
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-center gap-2 text-blue-800">
                <CalendarIcon size={16} />
                <span><strong>Date :</strong> {rawData.planification.date_planification}</span>
              </div>
              <div className="flex items-center gap-2 text-blue-800">
                <Zap size={16} />
                <span><strong>Algorithme :</strong> {rawData.planification.version_algorithme}</span>
              </div>
              <div className="flex items-center gap-2 text-blue-800">
                <Clock size={16} />
                <span><strong>Généré le :</strong> {rawData.planification.timestamp_generation}</span>
              </div>
            </div>
          </div>
        )}

        {/* Content based on active tab */}
        {activeTab === 'planning' && plan.length > 0 && (
          <div className="overflow-x-auto mb-8">
            <table className="min-w-full border-collapse border border-gray-300 text-sm">
              <thead className="bg-indigo-100 text-indigo-800 font-semibold">
                <tr>
                  <th className="p-3 border border-gray-300"># Ordre</th>
                  <th className="p-3 border border-gray-300">Client</th>
                  <th className="p-3 border border-gray-300">Adresse</th>
                  <th className="p-3 border border-gray-300">Produit</th>
                  <th className="p-3 border border-gray-300">Quantité</th>
                  <th className="p-3 border border-gray-300">Camion</th>
                  <th className="p-3 border border-gray-300">Chauffeur</th>
                  <th className="p-3 border border-gray-300">Stock</th>
                  <th className="p-3 border border-gray-300">Distance</th>
                  <th className="p-3 border border-gray-300">Temps trajet</th>
                  <th className="p-3 border border-gray-300">Coût</th>
                  <th className="p-3 border border-gray-300">Arrivée</th>
                  <th className="p-3 border border-gray-300">Départ</th>
                  <th className="p-3 border border-gray-300">Score</th>
                </tr>
              </thead>
              <tbody>
                {plan.map((item, i) => (
                  <tr key={i} className="odd:bg-white even:bg-indigo-50 hover:bg-indigo-100">
                    <td className="p-3 border text-center font-bold">{item.ordre_global}</td>
                    <td className="p-3 border">
                      <div className="font-medium">{item.client_nom}</div>
                      <div className="text-xs text-gray-500">
                        {item.client_telephone && `Tel: ${item.client_telephone}`}
                      </div>
                      <div className={`text-xs px-2 py-1 rounded mt-1 inline-block ${
                        item.client_type === 'entreprise' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {item.client_type}
                      </div>
                    </td>
                    <td className="p-3 border text-xs">{item.client_adresse}</td>
                    <td className="p-3 border">
                      <div className="font-medium">{item.produit}</div>
                      <div className={`text-xs px-1 py-0.5 rounded mt-1 inline-block ${getPriorityColor(item.priorite)}`}>
                        {item.priorite}
                      </div>
                    </td>
                    <td className="p-3 border">
                      <input 
                        type="number" 
                        min="1" 
                        value={item.quantite}
                        onChange={e => handleChange(i, 'quantite', Number(e.target.value))}
                        className="w-20 border rounded px-2 py-1"
                      />
                    </td>
                    <td className="p-3 border">
                      <select 
                        value={item.camion_id}
                        onChange={e => handleChange(i, 'camion_id', e.target.value)}
                        className="border rounded px-2 py-1 w-full text-xs"
                      >
                        {camionsDispo.map(c => (
                          <option key={c.id} value={c.id}>{c.code} (#{c.id})</option>
                        ))}
                      </select>
                      <div className="text-xs text-gray-500 mt-1">{item.camion_code}</div>
                    </td>
                    <td className="p-3 border">
                      <div className="text-xs font-medium">{item.chauffeur_nom}</div>
                      <div className="text-xs text-gray-500">{item.chauffeur_telephone}</div>
                    </td>
                    <td className="p-3 border">
                      <select 
                        value={item.stock_nom}
                        onChange={e => handleChange(i, 'stock_nom', e.target.value)}
                        className="border rounded px-2 py-1 w-full text-xs"
                      >
                        {stocksDispo.map(s => (
                          <option key={s.id} value={s.nom}>{s.nom}</option>
                        ))}
                      </select>
                      <div className="text-xs text-gray-500 mt-1">{item.stock_adresse}</div>
                    </td>
                    <td className="p-3 border text-center">
                      <span className="font-medium">{item.distance_km.toFixed(2)} km</span>
                    </td>
                    <td className="p-3 border text-center">
                      <span className="font-medium">{formatTime(item.temps_trajet_minutes)}</span>
                    </td>
                    <td className="p-3 border text-center">
                      <span className="font-medium text-green-600">{formatCurrency(item.cout_estime)}</span>
                    </td>
                    <td className="p-3 border text-center font-medium">{item.heure_arrivee_prevue}</td>
                    <td className="p-3 border text-center font-medium">{item.heure_depart_prevue}</td>
                    <td className="p-3 border text-center">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getScoreColor(item.score_affectation)}`}>
                        {item.score_affectation.toFixed(1)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Statistics Tab */}
        {activeTab === 'stats' && statistics && (
          <div className="space-y-6">
            {/* Résumé d'exécution */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Package size={20} className="text-blue-600" />
                  <h3 className="font-semibold text-blue-800">Commandes traitées</h3>
                </div>
                <p className="text-2xl font-bold text-blue-600">
                  {statistics.resume_execution.total_commandes_traitees}
                </p>
                <p className="text-sm text-blue-600">
                  {statistics.resume_execution.commandes_non_affectees} non affectée(s)
                </p>
              </div>
              
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Target size={20} className="text-green-600" />
                  <h3 className="font-semibold text-green-800">Taux de réussite</h3>
                </div>
                <p className="text-2xl font-bold text-green-600">
                  {statistics.resume_execution.taux_reussite}%
                </p>
              </div>

              <div className="bg-purple-50 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Clock size={20} className="text-purple-600" />
                  <h3 className="font-semibold text-purple-800">Temps d'exécution</h3>
                </div>
                <p className="text-2xl font-bold text-purple-600">
                  {statistics.resume_execution.temps_execution_ms.toFixed(0)}ms
                </p>
              </div>

              <div className="bg-orange-50 p-4 rounded-lg">
                <div className="flex items-center gap-2 mb-2">
                  <Activity size={20} className="text-orange-600" />
                  <h3 className="font-semibold text-orange-800">Efficacité globale</h3>
                </div>
                <p className="text-2xl font-bold text-orange-600">
                  {statistics.kpi_performance.efficacite_globale}%
                </p>
              </div>
            </div>

            {/* Métriques opérationnelles */}
            <div className="bg-gray-50 p-6 rounded-lg">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <BarChart3 size={20} />
                Métriques opérationnelles
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <p className="text-2xl font-bold text-indigo-600">
                    {statistics.metriques_operationnelles.distance_totale_km.toFixed(0)} km
                  </p>
                  <p className="text-sm text-gray-600">Distance totale</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-green-600">
                    {formatCurrency(statistics.metriques_operationnelles.cout_total_estime)}
                  </p>
                  <p className="text-sm text-gray-600">Coût total</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-blue-600">
                    {statistics.metriques_operationnelles.temps_total_heures.toFixed(1)}h
                  </p>
                  <p className="text-sm text-gray-600">Temps total</p>
                </div>
                <div className="text-center">
                  <p className="text-2xl font-bold text-purple-600">
                    {statistics.metriques_operationnelles.camions_utilises}/{statistics.metriques_operationnelles.camions_disponibles}
                  </p>
                  <p className="text-sm text-gray-600">Camions utilisés</p>
                </div>
              </div>
            </div>

            {/* KPI Performance */}
            <div className="bg-white border border-gray-200 p-6 rounded-lg">
              <h3 className="text-lg font-semibold mb-4">KPI de performance</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Coût moyen par km</p>
                  <p className="text-xl font-bold">{formatCurrency(statistics.kpi_performance.cout_moyen_par_km)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Distance moyenne par livraison</p>
                  <p className="text-xl font-bold">{statistics.kpi_performance.distance_moyenne_par_livraison.toFixed(1)} km</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Taux d'utilisation de la flotte</p>
                  <p className="text-xl font-bold">{statistics.kpi_performance.taux_utilisation_flotte}%</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Drivers Performance Tab */}
        {activeTab === 'drivers' && statistics?.performance_chauffeurs && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Users size={20} />
              Performance des chauffeurs
            </h3>
            <div className="grid gap-4">
              {statistics.performance_chauffeurs.map((chauffeur, i) => (
                <div key={i} className="bg-white border border-gray-200 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-semibold text-lg">{chauffeur.chauffeur_nom}</h4>
                    <div className="flex items-center gap-2">
                      <Star size={16} className="text-yellow-500" />
                      <span className="font-medium">{chauffeur.score_performance.toFixed(2)}</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Livraisons</p>
                      <p className="font-semibold">{chauffeur.nb_livraisons}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Efficacité km</p>
                      <p className="font-semibold">{chauffeur.efficacite_km.toFixed(2)}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Utilisation</p>
                      <p className="font-semibold">{chauffeur.taux_utilisation}%</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Coût/livraison</p>
                      <p className="font-semibold">{formatCurrency(chauffeur.cout_par_livraison)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Environmental Impact Tab */}
        {activeTab === 'environment' && statistics?.impact_environnemental && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold flex items-center gap-2 text-green-700">
              <Leaf size={20} />
              Impact environnemental
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-red-50 p-6 rounded-lg text-center">
                <div className="text-3xl mb-2">🏭</div>
                <p className="text-2xl font-bold text-red-600">
                  {statistics.impact_environnemental.co2_estime_kg.toFixed(1)} kg
                </p>
                <p className="text-sm text-red-700">CO₂ estimé</p>
              </div>
              <div className="bg-blue-50 p-6 rounded-lg text-center">
                <div className="text-3xl mb-2">⛽</div>
                <p className="text-2xl font-bold text-blue-600">
                  {statistics.impact_environnemental.carburant_estime_litres.toFixed(1)} L
                </p>
                <p className="text-sm text-blue-700">Carburant estimé</p>
              </div>
              <div className="bg-green-50 p-6 rounded-lg text-center">
                <div className="text-3xl mb-2">🌳</div>
                <p className="text-2xl font-bold text-green-600">
                  {statistics.impact_environnemental.equivalent_arbres_compenses}
                </p>
                <p className="text-sm text-green-700">Arbres à compenser</p>
              </div>
            </div>
          </div>
        )}

        {/* Recommendations Tab */}
        {activeTab === 'recommendations' && statistics?.recommandations && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Target size={20} />
              Recommandations d'optimisation
            </h3>
            <div className="space-y-4">
              {statistics.recommandations.map((rec, i) => (
                <div key={i} className={`p-4 rounded-lg border-l-4 ${
                  rec.priorite === 'haute' ? 'border-red-500 bg-red-50' :
                  rec.priorite === 'moyenne' ? 'border-yellow-500 bg-yellow-50' :
                  'border-green-500 bg-green-50'
                }`}>
                  <div className="flex items-start gap-3">
                    <AlertTriangle size={20} className={
                      rec.priorite === 'haute' ? 'text-red-600' :
                      rec.priorite === 'moyenne' ? 'text-yellow-600' :
                      'text-green-600'
                    } />
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(rec.priorite)}`}>
                          {rec.priorite.toUpperCase()}
                        </span>
                        <span className="text-sm text-gray-600">{rec.type.replace('_', ' ')}</span>
                      </div>
                      <p className="text-gray-800">{rec.message}</p>
                      {rec.economie_estimee && (
                        <p className="text-sm text-green-600 mt-2">
                          💰 Économie potentielle: {formatCurrency(rec.economie_estimee)}
                        </p>
                      )}
                      {rec.camions_concernes && (
                        <p className="text-sm text-gray-600 mt-1">
                          🚛 Camions concernés: {rec.camions_concernes.join(', ')}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Empty state */}
        {!planGenerated && plan.length === 0 && !loading && !message && (
          <div className="text-center text-gray-400 mt-20">
            <Truck size={64} className="mx-auto mb-4 opacity-40" />
            <p className="text-lg font-medium">Aucun plan généré pour cette date.</p>
            <p>Sélectionnez une date et cliquez sur <strong>Générer le plan</strong>.</p>
          </div>
        )}

        {/* Raw Data Debug (optional - can be removed in production) */}
        {rawData && (
          <details className="bg-gray-100 p-5 border border-gray-300 rounded mb-8">
            <summary className="font-semibold mb-2 cursor-pointer hover:text-indigo-600">
              Données brutes du backend (Debug)
            </summary>
            <pre className="text-xs font-mono overflow-auto max-h-96 bg-white p-4 rounded border">
              {JSON.stringify(rawData, null, 2)}
            </pre>
          </details>
        )}

        {/* Detailed Truck Statistics */}
        {activeTab === 'planning' && statistics?.statistiques_detaillees_camions && (
          <div className="mt-8 space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Truck size={20} />
              Détails des camions
            </h3>
            <div className="grid gap-4">
              {statistics.statistiques_detaillees_camions.map((camion, i) => (
                <div key={i} className="bg-white border border-gray-200 p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Truck size={20} className="text-indigo-600" />
                      <h4 className="font-semibold text-lg">{camion.camion_code}</h4>
                      <span className="text-sm text-gray-600">({camion.chauffeur_nom})</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`px-3 py-1 rounded text-sm font-medium ${
                        camion.taux_utilisation >= 80 ? 'bg-green-100 text-green-800' :
                        camion.taux_utilisation >= 50 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-red-100 text-red-800'
                      }`}>
                        {camion.taux_utilisation}% utilisé
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Distance totale</p>
                      <p className="font-semibold">{camion.distance_totale_km.toFixed(2)} km</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Coût total</p>
                      <p className="font-semibold text-green-600">{formatCurrency(camion.cout_total_estime)}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Temps total</p>
                      <p className="font-semibold">{formatTime(camion.temps_total_minutes)}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Livraisons</p>
                      <p className="font-semibold">{camion.nb_livraisons}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Capacité</p>
                      <p className="font-semibold">{camion.capacite_utilisee}/{camion.capacite_totale}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Fin prévue</p>
                      <p className="font-semibold">{camion.heure_fin_prevue}</p>
                    </div>
                  </div>
                  
                  <div className="mt-3 pt-3 border-t border-gray-200">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Rentabilité estimée:</span>
                      <span className="font-semibold text-green-600">{formatCurrency(camion.rentabilite_estimee)}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600">Efficacité kilométrique:</span>
                      <span className="font-semibold">{camion.efficacite_kilometrique.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Cluster Analysis */}
        {activeTab === 'stats' && statistics?.analyse_clusters && (
          <div className="mt-8 space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2">
              <Layers size={20} />
              Analyse des clusters géographiques
            </h3>
            <div className="grid gap-4">
              {statistics.analyse_clusters.map((cluster, i) => (
                <div key={i} className="bg-white border border-gray-200 p-4 rounded-lg">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-4 h-4 rounded-full bg-indigo-600"></div>
                    <h4 className="font-semibold">Cluster {i + 1}</h4>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">Commandes</p>
                      <p className="font-semibold text-lg">{cluster.nb_commandes}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Quantité totale</p>
                      <p className="font-semibold text-lg">{cluster.quantite_totale}</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Distance moyenne</p>
                      <p className="font-semibold text-lg">{cluster.distance_moyenne.toFixed(2)} km</p>
                    </div>
                    <div>
                      <p className="text-gray-600">Camions utilisés</p>
                      <p className="font-semibold text-lg">{cluster.camions_utilises}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Algorithm Information */}
        {activeTab === 'stats' && statistics?.algorithmes_utilises && (
          <div className="mt-8 bg-gray-50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Settings size={20} />
              Algorithmes utilisés
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="font-medium text-gray-700">Clustering:</p>
                <p className="text-gray-600">{statistics.algorithmes_utilises.clustering}</p>
              </div>
              <div>
                <p className="font-medium text-gray-700">Affectation:</p>
                <p className="text-gray-600">{statistics.algorithmes_utilises.affectation}</p>
              </div>
              <div>
                <p className="font-medium text-gray-700">Optimisation des tournées:</p>
                <p className="text-gray-600">{statistics.algorithmes_utilises.optimisation_tournees}</p>
              </div>
              <div>
                <p className="font-medium text-gray-700">Évaluation historique:</p>
                <p className="text-gray-600">{statistics.algorithmes_utilises.evaluation_historique}</p>
              </div>
              <div className="md:col-span-2">
                <p className="font-medium text-gray-700">Prédiction des coûts:</p>
                <p className="text-gray-600">{statistics.algorithmes_utilises.prediction_couts}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    </>
    
  );
};

export default DeliveryPlanning;