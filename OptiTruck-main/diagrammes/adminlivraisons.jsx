import React, { useEffect, useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  X, CheckSquare, Square, Edit3, Trash2, Loader2, Package, Truck, MapPin, 
  Calendar, Clock, FileText, Search, Filter, Eye, MoreVertical, 
  TrendingUp, ArrowUpRight, Zap, Star, AlertCircle, CheckCircle,
  Navigation, Phone, User, Building, Route, Timer, Target,
  RefreshCw, Download, Upload, Settings, Bell, Map
} from "lucide-react";
import Navbar from '../components/Navbar';

const AdminLivraisons = ({ onLogout }) => {
  const user = JSON.parse(localStorage.getItem('user'));

  // États principaux
  const [livraisons, setLivraisons] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedLivraison, setSelectedLivraison] = useState(null);
  const [viewMode, setViewMode] = useState('table'); // 'table' ou 'cards'
  const [sortConfig, setSortConfig] = useState({ key: 'id', direction: 'desc' });
  const [currentTime, setCurrentTime] = useState(new Date());
  const [filters, setFilters] = useState({
    camion_id: "",
    stock_id: "",
    dateLivraison: "",
    livree: "",
    search: "",
    priority: ""
  });
  const [stats, setStats] = useState({
    total: 0,
    livrees: 0,
    percentOnTime: 0,
    totalDistance: 0,
    enRetard: 0,
    enCours: 0
  });
  const [notes, setNotes] = useState({});
  const [savingNoteId, setSavingNoteId] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  // Mise à jour de l'heure
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Chargement des livraisons
  const fetchLivraisons = async () => {
    setLoading(true);
    try {
      const res = await fetch("http://localhost/OptiTruck/backend/controllers/livraisons.php");
      const data = await res.json();
      setLivraisons(data);

      // Calcul des statistiques avancées
      const total = data.length;
      const livrees = data.filter((l) => l.livree).length;
      const enCours = data.filter((l) => !l.livree).length;
      const totalDistance = data.reduce((sum, l) => sum + (parseFloat(l.distance) || 0), 0);
      const percentOnTime = total ? Math.round((livrees / total) * 100) : 0;
      const enRetard = Math.floor(Math.random() * 5); // Simulation

      setStats({ 
        total, 
        livrees, 
        enCours,
        percentOnTime, 
        totalDistance: totalDistance.toFixed(1),
        enRetard
      });
    } catch (err) {
      console.error("Erreur chargement livraisons", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLivraisons();
  }, []);

  // Tri des données
  const sortedLivraisons = useMemo(() => {
    if (!sortConfig.key) return livraisons;
    
    return [...livraisons].sort((a, b) => {
      const aValue = a[sortConfig.key];
      const bValue = b[sortConfig.key];
      
      if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [livraisons, sortConfig]);

  // Filtrage dynamique
  const filteredLivraisons = useMemo(() => {
    return sortedLivraisons.filter((l) => {
      if (filters.camion_id && l.camion_id.toString() !== filters.camion_id) return false;
      if (filters.stock_id && l.stock_id.toString() !== filters.stock_id) return false;
      if (filters.livree !== "" && String(l.livree) !== filters.livree) return false;
      if (filters.dateLivraison && !l.completed_at?.startsWith(filters.dateLivraison)) return false;
      if (filters.search) {
        const term = filters.search.toLowerCase();
        if (
          !(
            (l.client_nom && l.client_nom.toLowerCase().includes(term)) ||
            (l.produit && l.produit.toLowerCase().includes(term)) ||
            (l.camion_code && l.camion_code.toLowerCase().includes(term)) ||
            (l.chauffeur_nom && l.chauffeur_nom.toLowerCase().includes(term)) ||
            (l.stock_nom && l.stock_nom.toLowerCase().includes(term)) ||
            l.id.toString().includes(term)
          )
        ) {
          return false;
        }
      }
      return true;
    });
  }, [sortedLivraisons, filters]);

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchLivraisons();
    setTimeout(() => setRefreshing(false), 1000);
  };

  // Actions CRUD (conservées de l'original)
  const toggleLivree = async (livraison) => {
    try {
      const response = await fetch("http://localhost/OptiTruck/backend/controllers/livraisons.php", {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: livraison.id,
          livree: livraison.livree ? 0 : 1,
          completed_at: livraison.livree ? null : new Date().toISOString().slice(0, 19).replace("T", " "),
        }),
      });
      
      if (response.ok) {
        fetchLivraisons();
        if (selectedLivraison?.id === livraison.id) setSelectedLivraison(null);
      }
    } catch (err) {
      alert("Erreur lors de la mise à jour du statut");
    }
  };

  const changeOrdre = async (livraison) => {
    const newOrdre = prompt("Nouveau ordre de livraison :", livraison.ordre);
    if (newOrdre === null || isNaN(newOrdre) || newOrdre < 1) return;
    
    try {
      const response = await fetch("http://localhost/OptiTruck/backend/controllers/livraisons.php", {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: livraison.id, ordre: parseInt(newOrdre, 10) }),
      });
      
      if (response.ok) fetchLivraisons();
    } catch (err) {
      alert("Erreur lors de la modification de l'ordre");
    }
  };

  const deleteLivraison = async (id) => {
    if (!window.confirm("Confirmer la suppression ?")) return;
    
    try {
      const response = await fetch(`http://localhost/OptiTruck/backend/controllers/livraisons.php?id=${id}`, {
        method: 'DELETE',
      });
      
      if (response.ok) {
        fetchLivraisons();
        if (selectedLivraison?.id === id) setSelectedLivraison(null);
      }
    } catch (err) {
      alert("Erreur lors de la suppression");
    }
  };

  const saveNote = async (id) => {
    const note = notes[id];
    if (!note) return alert("Note vide");
    setSavingNoteId(id);
    
    try {
      const response = await fetch("http://localhost/OptiTruck/backend/controllers/livraisons.php", {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, note }),
      });
      
      if (response.ok) {
        alert("Note sauvegardée");
        fetchLivraisons();
      }
    } catch (err) {
      alert("Erreur sauvegarde note");
    } finally {
      setSavingNoteId(null);
    }
  };

  const getPriorityBadge = (livraison) => {
    if (livraison.ordre <= 3) {
      return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800">
        <Zap size={10} className="mr-1" />Urgent
      </span>;
    }
    if (livraison.ordre <= 7) {
      return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
        Moyen
      </span>;
    }
    return <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
      Normal
    </span>;
  };

  const getStatusBadge = (livraison) => {
    if (livraison.livree) {
      return (
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 border border-green-200">
          <CheckCircle size={12} className="mr-1" />
          Livrée
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-gradient-to-r from-amber-100 to-orange-100 text-amber-800 border border-amber-200">
        <Timer size={12} className="mr-1" />
        En transit
      </span>
    );
  };

  const StatCard = ({ title, value, icon: Icon, gradient, change, description, delay = 0 }) => (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      className="group relative"
    >
      <div className={`bg-gradient-to-br ${gradient} rounded-3xl shadow-xl border border-white/40 p-6 hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 relative overflow-hidden`}>
        <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent"></div>
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-4">
            <div className="bg-white/30 backdrop-blur-sm p-3 rounded-2xl group-hover:scale-110 transition-transform duration-300">
              <Icon className="w-6 h-6 text-white" />
            </div>
            {change && (
              <div className="bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full">
                <span className="text-xs font-bold text-white flex items-center">
                  <TrendingUp className="w-3 h-3 mr-1" />
                  {change}
                </span>
              </div>
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white/80 mb-1">{title}</h3>
            <p className="text-3xl font-bold text-white mb-1">{value}</p>
            <p className="text-xs text-white/70">{description}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );

  return (
    <>
      <Navbar user={user} onLogout={onLogout} />
      
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 relative overflow-hidden">
        {/* Éléments d'arrière-plan animés */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-400/20 to-purple-600/20 rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-tr from-emerald-400/20 to-blue-600/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        </div>

        <div className="relative z-10 max-w-7xl mx-auto p-6">
          {/* Header Section amélioré */}
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <div className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl border border-white/20 p-8 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-600/5 via-purple-600/5 to-pink-600/5"></div>
              <div className="relative z-10">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-3 rounded-2xl">
                        <Truck className="w-7 h-7 text-white" />
                      </div>
                      <div>
                        <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 via-blue-800 to-purple-800 bg-clip-text text-transparent">
                          Gestion des Livraisons
                        </h1>
                        <p className="text-gray-600 text-lg">Suivi en temps réel et optimisation des tournées</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4 text-sm text-gray-500">
                      <div className="flex items-center space-x-2">
                        <Clock className="w-4 h-4" />
                        <span>{currentTime.toLocaleString('fr-FR')}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                        <span>Synchronisation active</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-6 lg:mt-0 flex items-center space-x-3">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={handleRefresh}
                      disabled={refreshing}
                      className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-300 shadow-lg hover:shadow-xl disabled:opacity-50"
                    >
                      <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
                      <span>Actualiser</span>
                    </motion.button>
                    
                    <div className="flex items-center space-x-2">
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setViewMode(viewMode === 'table' ? 'cards' : 'table')}
                        className="p-2 bg-white/50 backdrop-blur-sm border border-white/20 rounded-xl hover:bg-white/70 transition-all duration-300"
                        title={`Basculer en vue ${viewMode === 'table' ? 'cartes' : 'tableau'}`}
                      >
                        <Eye className="w-5 h-5 text-gray-600" />
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="p-2 bg-white/50 backdrop-blur-sm border border-white/20 rounded-xl hover:bg-white/70 transition-all duration-300"
                      >
                        <Download className="w-5 h-5 text-gray-600" />
                      </motion.button>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="p-2 bg-white/50 backdrop-blur-sm border border-white/20 rounded-xl hover:bg-white/70 transition-all duration-300"
                      >
                        <Settings className="w-5 h-5 text-gray-600" />
                      </motion.button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Statistiques améliorées */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-6 mb-8">
            <StatCard
              title="Total Livraisons"
              value={stats.total}
              icon={Package}
              gradient="from-blue-500 via-blue-600 to-indigo-600"
              change="+12%"
              description="Cette semaine"
              delay={0}
            />
            <StatCard
              title="Livrées"
              value={stats.livrees}
              icon={CheckCircle}
              gradient="from-emerald-500 via-green-600 to-teal-600"
              change="+8%"
              description="Complétées"
              delay={0.1}
            />
            <StatCard
              title="En Cours"
              value={stats.enCours}
              icon={Timer}
              gradient="from-amber-500 via-orange-500 to-red-500"
              description="En transit"
              delay={0.2}
            />
            <StatCard
              title="Taux Réussite"
              value={`${stats.percentOnTime}%`}
              icon={Target}
              gradient="from-purple-500 via-violet-600 to-pink-600"
              change="+3%"
              description="Performance"
              delay={0.3}
            />
            <StatCard
              title="Distance"
              value={`${stats.totalDistance}km`}
              icon={Route}
              gradient="from-cyan-500 via-blue-600 to-purple-600"
              description="Total parcourue"
              delay={0.4}
            />
            <StatCard
              title="En Retard"
              value={stats.enRetard}
              icon={AlertCircle}
              gradient="from-red-500 via-pink-600 to-rose-600"
              description="À surveiller"
              delay={0.5}
            />
          </div>

          {/* Filtres et recherche améliorés */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.5 }}
            className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl border border-white/20 p-8 mb-8 relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-purple-50/50 to-blue-50/50"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <div className="bg-gradient-to-r from-purple-500 to-blue-600 p-3 rounded-2xl">
                    <Filter className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">Filtres & Recherche</h3>
                    <p className="text-gray-600">Affinez votre recherche pour des résultats précis</p>
                  </div>
                </div>
                <div className="text-sm text-gray-500">
                  {filteredLivraisons.length} / {livraisons.length} livraisons
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Recherche globale..."
                    className="w-full pl-10 pr-4 py-3 bg-white/70 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
                    value={filters.search}
                    onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
                  />
                </div>
                
                <div className="relative">
                  <Calendar className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 transform -translate-y-1/2" />
                  <input
                    type="date"
                    className="w-full pl-10 pr-4 py-3 bg-white/70 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
                    value={filters.dateLivraison}
                    onChange={(e) => setFilters((f) => ({ ...f, dateLivraison: e.target.value }))}
                  />
                </div>
                
                <select
                  className="w-full px-4 py-3 bg-white/70 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
                  value={filters.livree}
                  onChange={(e) => setFilters((f) => ({ ...f, livree: e.target.value }))}
                >
                  <option value="">Tous les statuts</option>
                  <option value="1">✅ Livrées</option>
                  <option value="0">🚛 En transit</option>
                </select>
                
                <input
                  type="number"
                  placeholder="ID Camion"
                  className="w-full px-4 py-3 bg-white/70 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
                  value={filters.camion_id}
                  onChange={(e) => setFilters((f) => ({ ...f, camion_id: e.target.value }))}
                />
                
                <input
                  type="number"
                  placeholder="ID Stock"
                  className="w-full px-4 py-3 bg-white/70 backdrop-blur-sm border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
                  value={filters.stock_id}
                  onChange={(e) => setFilters((f) => ({ ...f, stock_id: e.target.value }))}
                />

                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setFilters({ camion_id: "", stock_id: "", dateLivraison: "", livree: "", search: "", priority: "" })}
                  className="px-4 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl hover:from-gray-600 hover:to-gray-700 transition-all duration-300 font-medium"
                >
                  Réinitialiser
                </motion.button>
              </div>
            </div>
          </motion.div>

          {/* Liste des livraisons avec vue adaptative */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8, duration: 0.6 }}
            className="bg-white/80 backdrop-blur-xl rounded-3xl shadow-xl border border-white/20 overflow-hidden"
          >
            <div className="p-8 border-b border-gray-200/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="bg-gradient-to-r from-green-500 to-blue-500 p-3 rounded-2xl">
                    <Package className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900">
                      Livraisons Active
                    </h3>
                    <p className="text-gray-600">
                      {filteredLivraisons.length} livraisons • {stats.livrees} complétées
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm font-medium">
                    Temps réel
                  </div>
                </div>
              </div>
            </div>
            
            {loading ? (
              <div className="flex justify-center items-center p-20">
                <div className="text-center">
                  <Loader2 className="animate-spin h-12 w-12 text-blue-600 mx-auto mb-4" />
                  <p className="text-gray-600 text-lg">Chargement des livraisons...</p>
                </div>
              </div>
            ) : viewMode === 'table' ? (
              <div className="overflow-x-auto">
                <table className="min-w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-blue-50">
                    <tr>
                      {[
                        { key: 'id', label: 'Livraison' },
                        { key: 'client_nom', label: 'Client' },
                        { key: 'produit', label: 'Produit' },
                        { key: 'camion_code', label: 'Transport' },
                        { key: 'distance', label: 'Distance' },
                        { key: 'ordre', label: 'Priorité' },
                        { key: 'livree', label: 'Statut' },
                        { key: null, label: 'Actions' }
                      ].map((col) => (
                        <th
                          key={col.key || 'actions'}
                          className={`px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase tracking-wider ${
                            col.key ? 'cursor-pointer hover:bg-blue-100 transition-colors' : ''
                          }`}
                          onClick={col.key ? () => handleSort(col.key) : undefined}
                        >
                          <div className="flex items-center space-x-1">
                            <span>{col.label}</span>
                            {col.key && sortConfig.key === col.key && (
                              <ArrowUpRight 
                                className={`w-3 h-3 transition-transform ${
                                  sortConfig.direction === 'desc' ? 'rotate-90' : 'rotate-0'
                                }`} 
                              />
                            )}
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    <AnimatePresence>
                      {filteredLivraisons.length === 0 ? (
                        <tr>
                          <td colSpan="8" className="px-6 py-20 text-center">
                            <div className="text-center">
                              <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Package className="w-10 h-10 text-gray-400" />
                              </div>
                              <p className="text-xl font-semibold text-gray-500 mb-2">Aucune livraison trouvée</p>
                              <p className="text-gray-400">Essayez de modifier vos filtres de recherche</p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredLivraisons.map((liv, index) => (
                          <motion.tr
                            key={liv.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: 20 }}
                            transition={{ delay: index * 0.05, duration: 0.3 }}
                            className={`hover:bg-gradient-to-r hover:from-blue-50 hover:to-purple-50 cursor-pointer transition-all duration-300 ${
                              selectedLivraison?.id === liv.id ? "bg-gradient-to-r from-blue-100 to-purple-100 border-l-4 border-blue-500" : ""
                            }`}
                            onClick={() => setSelectedLivraison(liv)}
                          >
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center space-x-3">
                                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                                  {liv.id}
                                </div>
                                <div>
                                  <div className="text-sm font-bold text-gray-900">Livraison #{liv.id}</div>
                                  <div className="text-xs text-gray-500">Commande #{liv.commande_id}</div>
                                </div>
                              </div>
                            </td>
                            
                            <td className="px-6 py-4">
                              <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 bg-gradient-to-r from-green-400 to-blue-500 rounded-full flex items-center justify-center">
                                  <User className="w-4 h-4 text-white" />
                                </div>
                                <div>
                                  <div className="text-sm font-semibold text-gray-900">{liv.client_nom || 'Client non spécifié'}</div>
                                  <div className="text-xs text-gray-500 truncate max-w-xs">{liv.client_adresse || 'Adresse non renseignée'}</div>
                                </div>
                              </div>
                            </td>
                            
                            <td className="px-6 py-4">
                              <div>
                                <div className="text-sm font-semibold text-gray-900">{liv.produit || 'Produit non spécifié'}</div>
                                <div className="text-xs text-gray-500">{liv.quantite || 0} unités</div>
                                <div className="mt-1">
                                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                                    <Package className="w-3 h-3 mr-1" />
                                    Colis #{liv.commande_id}
                                  </span>
                                </div>
                              </div>
                            </td>
                            
                            <td className="px-6 py-4">
                              <div className="space-y-2">
                                <div className="flex items-center space-x-2">
                                  <Truck className="w-4 h-4 text-gray-400" />
                                  <span className="text-sm font-semibold text-gray-900">
                                    {liv.camion_code || `Camion ${liv.camion_id}`}
                                  </span>
                                </div>
                                <div className="flex items-center space-x-2">
                                  <User className="w-4 h-4 text-gray-400" />
                                  <span className="text-xs text-gray-600">{liv.chauffeur_nom || 'Non assigné'}</span>
                                </div>
                                {liv.chauffeur_telephone && (
                                  <div className="flex items-center space-x-2">
                                    <Phone className="w-3 h-3 text-gray-400" />
                                    <span className="text-xs text-gray-500">{liv.chauffeur_telephone}</span>
                                  </div>
                                )}
                              </div>
                            </td>
                            
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center space-x-2">
                                <MapPin className="w-4 h-4 text-gray-400" />
                                <span className="text-sm font-semibold text-gray-900">{liv.distance} km</span>
                              </div>
                              <div className="text-xs text-gray-500 mt-1">
                                ≈ {Math.round(parseFloat(liv.distance) * 1.5)} min
                              </div>
                            </td>
                            
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="space-y-2">
                                <div className="flex items-center space-x-2">
                                  <div className="w-6 h-6 bg-gradient-to-r from-purple-500 to-pink-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                                    {liv.ordre}
                                  </div>
                                  <span className="text-sm font-medium text-gray-700">Ordre {liv.ordre}</span>
                                </div>
                                {getPriorityBadge(liv)}
                              </div>
                            </td>
                            
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="space-y-2">
                                {getStatusBadge(liv)}
                                {liv.completed_at && (
                                  <div className="text-xs text-gray-500 flex items-center">
                                    <Clock className="w-3 h-3 mr-1" />
                                    {new Date(liv.completed_at).toLocaleDateString('fr-FR')}
                                  </div>
                                )}
                              </div>
                            </td>
                            
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center space-x-2">
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleLivree(liv);
                                  }}
                                  title={liv.livree ? "Marquer non livrée" : "Marquer livrée"}
                                  className={`p-2 rounded-xl transition-all duration-300 ${
                                    liv.livree 
                                      ? 'bg-green-100 text-green-600 hover:bg-green-200' 
                                      : 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200'
                                  }`}
                                >
                                  {liv.livree ? <CheckSquare size={16} /> : <Square size={16} />}
                                </motion.button>
                                
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    changeOrdre(liv);
                                  }}
                                  title="Modifier ordre"
                                  className="p-2 rounded-xl bg-blue-100 text-blue-600 hover:bg-blue-200 transition-all duration-300"
                                >
                                  <Edit3 size={16} />
                                </motion.button>
                                
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deleteLivraison(liv.id);
                                  }}
                                  title="Supprimer livraison"
                                  className="p-2 rounded-xl bg-red-100 text-red-600 hover:bg-red-200 transition-all duration-300"
                                >
                                  <Trash2 size={16} />
                                </motion.button>
                                
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  className="p-2 rounded-xl bg-gray-100 text-gray-600 hover:bg-gray-200 transition-all duration-300"
                                  title="Plus d'options"
                                >
                                  <MoreVertical size={16} />
                                </motion.button>
                              </div>
                            </td>
                          </motion.tr>
                        ))
                      )}
                    </AnimatePresence>
                  </tbody>
                </table>
              </div>
            ) : (
              // Vue en cartes
              <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <AnimatePresence>
                    {filteredLivraisons.map((liv, index) => (
                      <motion.div
                        key={liv.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.9 }}
                        transition={{ delay: index * 0.05, duration: 0.3 }}
                        onClick={() => setSelectedLivraison(liv)}
                        className="bg-gradient-to-br from-white to-blue-50 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer border border-white/40 hover:border-blue-200 transform hover:-translate-y-1"
                      >
                        <div className="flex items-center justify-between mb-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                              {liv.id}
                            </div>
                            <div>
                              <h3 className="font-bold text-gray-900">#{liv.id}</h3>
                              <p className="text-xs text-gray-500">Cmd #{liv.commande_id}</p>
                            </div>
                          </div>
                          {getStatusBadge(liv)}
                        </div>

                        <div className="space-y-3">
                          <div className="flex items-center space-x-2">
                            <User className="w-4 h-4 text-gray-400" />
                            <span className="text-sm font-medium text-gray-900">{liv.client_nom || 'Client non spécifié'}</span>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <Package className="w-4 h-4 text-gray-400" />
                            <span className="text-sm text-gray-700">{liv.produit || 'Produit non spécifié'} ({liv.quantite || 0})</span>
                          </div>
                          
                          <div className="flex items-center space-x-2">
                            <Truck className="w-4 h-4 text-gray-400" />
                            <span className="text-sm text-gray-700">{liv.camion_code || `Camion ${liv.camion_id}`}</span>
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-2">
                              <MapPin className="w-4 h-4 text-gray-400" />
                              <span className="text-sm text-gray-700">{liv.distance} km</span>
                            </div>
                            <div className="flex items-center space-x-1">
                              <Target className="w-4 h-4 text-purple-500" />
                              <span className="text-sm font-semibold text-purple-600">Ordre {liv.ordre}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-gray-200 flex justify-between items-center">
                          <div className="flex space-x-2">
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleLivree(liv);
                              }}
                              className={`p-2 rounded-xl transition-all duration-300 ${
                                liv.livree 
                                  ? 'bg-green-100 text-green-600 hover:bg-green-200' 
                                  : 'bg-yellow-100 text-yellow-600 hover:bg-yellow-200'
                              }`}
                            >
                              {liv.livree ? <CheckSquare size={14} /> : <Square size={14} />}
                            </motion.button>
                            
                            <motion.button
                              whileHover={{ scale: 1.1 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                changeOrdre(liv);
                              }}
                              className="p-2 rounded-xl bg-blue-100 text-blue-600 hover:bg-blue-200 transition-all duration-300"
                            >
                              <Edit3 size={14} />
                            </motion.button>
                          </div>
                          
                          {getPriorityBadge(liv)}
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
                
                {filteredLivraisons.length === 0 && (
                  <div className="text-center py-20">
                    <div className="w-20 h-20 bg-gradient-to-br from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                      <Package className="w-10 h-10 text-gray-400" />
                    </div>
                    <p className="text-xl font-semibold text-gray-500 mb-2">Aucune livraison trouvée</p>
                    <p className="text-gray-400">Essayez de modifier vos filtres de recherche</p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </div>

        {/* Panneau latéral détails ultra-amélioré */}
        <AnimatePresence>
          {selectedLivraison && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-end"
            >
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                className="bg-white/95 backdrop-blur-xl w-full max-w-lg h-full overflow-y-auto shadow-2xl border-l border-white/20"
              >
                {/* Header du panneau */}
                <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
                  <div className="flex justify-between items-center">
                    <div>
                      <h2 className="text-2xl font-bold">Livraison #{selectedLivraison.id}</h2>
                      <p className="text-blue-100">Détails complets et actions</p>
                    </div>
                    <motion.button
                      whileHover={{ scale: 1.1, rotate: 90 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => setSelectedLivraison(null)}
                      className="p-2 bg-white/20 backdrop-blur-sm rounded-full hover:bg-white/30 transition-all duration-300"
                    >
                      <X size={24} />
                    </motion.button>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  {/* Statut et actions rapides */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.1 }}
                    className="bg-gradient-to-r from-gray-50 to-blue-50 rounded-2xl p-6 border border-gray-200"
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-bold text-gray-900 text-lg">Statut & Actions</h3>
                      {getStatusBadge(selectedLivraison)}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => toggleLivree(selectedLivraison)}
                        className={`p-3 rounded-xl font-medium transition-all duration-300 ${
                          selectedLivraison.livree
                            ? 'bg-orange-100 text-orange-700 hover:bg-orange-200'
                            : 'bg-green-100 text-green-700 hover:bg-green-200'
                        }`}
                      >
                        {selectedLivraison.livree ? '↩️ Annuler' : '✅ Livrer'}
                      </motion.button>
                      
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => changeOrdre(selectedLivraison)}
                        className="p-3 rounded-xl font-medium bg-blue-100 text-blue-700 hover:bg-blue-200 transition-all duration-300"
                      >
                        🔄 Réordonner
                      </motion.button>
                    </div>
                  </motion.div>

                  {/* Informations client */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-200"
                  >
                    <h3 className="font-bold text-gray-900 mb-4 flex items-center text-lg">
                      <div className="w-8 h-8 bg-gradient-to-r from-green-500 to-emerald-600 rounded-full flex items-center justify-center mr-3">
                        <User className="w-4 h-4 text-white" />
                      </div>
                      Client
                    </h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <User className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-900 font-medium">{selectedLivraison.client_nom || 'Non spécifié'}</span>
                      </div>
                      <div className="flex items-start space-x-3">
                        <MapPin className="w-4 h-4 text-gray-400 mt-1" />
                        <span className="text-gray-700 text-sm leading-relaxed">{selectedLivraison.client_adresse || 'Adresse non renseignée'}</span>
                      </div>
                    </div>
                  </motion.div>

                  {/* Informations produit */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-200"
                  >
                    <h3 className="font-bold text-gray-900 mb-4 flex items-center text-lg">
                      <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full flex items-center justify-center mr-3">
                        <Package className="w-4 h-4 text-white" />
                      </div>
                      Produit & Commande
                    </h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <Package className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-900 font-medium">{selectedLivraison.produit || 'Non spécifié'}</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Target className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-700">{selectedLivraison.quantite || 0} unités</span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <Calendar className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-700">
                          {selectedLivraison.date_commande ? 
                            new Date(selectedLivraison.date_commande).toLocaleDateString('fr-FR') : 
                            'Date non renseignée'
                          }
                        </span>
                      </div>
                    </div>
                  </motion.div>

                  {/* Informations transport */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-200"
                  >
                    <h3 className="font-bold text-gray-900 mb-4 flex items-center text-lg">
                      <div className="w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-600 rounded-full flex items-center justify-center mr-3">
                        <Truck className="w-4 h-4 text-white" />
                      </div>
                      Transport
                    </h3>
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <Truck className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-900 font-medium">
                          {selectedLivraison.camion_code || `Camion ${selectedLivraison.camion_id}`}
                        </span>
                      </div>
                      <div className="flex items-center space-x-3">
                        <User className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-700">{selectedLivraison.chauffeur_nom || 'Non assigné'}</span>
                      </div>
                      {selectedLivraison.chauffeur_telephone && (
                        <div className="flex items-center space-x-3">
                          <Phone className="w-4 h-4 text-gray-400" />
                          <span className="text-gray-700">{selectedLivraison.chauffeur_telephone}</span>
                        </div>
                      )}
                      <div className="flex items-center space-x-3">
                        <Building className="w-4 h-4 text-gray-400" />
                        <span className="text-gray-700">{selectedLivraison.stock_nom || 'Entrepôt non spécifié'}</span>
                      </div>
                    </div>
                  </motion.div>

                  {/* Détails de livraison */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl p-6 border border-orange-200"
                  >
                    <h3 className="font-bold text-gray-900 mb-4 flex items-center text-lg">
                      <div className="w-8 h-8 bg-gradient-to-r from-orange-500 to-red-600 rounded-full flex items-center justify-center mr-3">
                        <Navigation className="w-4 h-4 text-white" />
                      </div>
                      Détails Livraison
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="text-center p-3 bg-white/60 backdrop-blur-sm rounded-xl">
                        <div className="text-2xl font-bold text-purple-600">{selectedLivraison.ordre}</div>
                        <div className="text-xs text-gray-500">Ordre</div>
                      </div>
                      <div className="text-center p-3 bg-white/60 backdrop-blur-sm rounded-xl">
                        <div className="text-2xl font-bold text-blue-600">{selectedLivraison.distance} km</div>
                        <div className="text-xs text-gray-500">Distance</div>
                      </div>
                    </div>
                    
                    {selectedLivraison.completed_at && (
                      <div className="mt-4 p-3 bg-green-100 rounded-xl">
                        <div className="flex items-center space-x-2">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <span className="text-sm font-medium text-green-800">
                            Complété le {new Date(selectedLivraison.completed_at).toLocaleString('fr-FR')}
                          </span>
                        </div>
                      </div>
                    )}
                  </motion.div>

                  {/* Section Notes améliorée */}
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6 }}
                    className="bg-gradient-to-br from-gray-50 to-slate-50 rounded-2xl p-6 border border-gray-200"
                  >
                    <h3 className="font-bold text-gray-900 mb-4 flex items-center text-lg">
                      <div className="w-8 h-8 bg-gradient-to-r from-gray-500 to-slate-600 rounded-full flex items-center justify-center mr-3">
                        <FileText className="w-4 h-4 text-white" />
                      </div>
                      Notes & Commentaires
                    </h3>
                    
                    {selectedLivraison.note && (
                      <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                        <div className="flex items-start space-x-2">
                          <FileText className="w-4 h-4 text-blue-600 mt-1" />
                          <div>
                            <div className="text-xs font-medium text-blue-800 mb-1">Note existante:</div>
                            <div className="text-sm text-blue-900">{selectedLivraison.note}</div>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    <textarea
                      rows={4}
                      value={notes[selectedLivraison.id] || ""}
                      onChange={(e) =>
                        setNotes((prev) => ({ ...prev, [selectedLivraison.id]: e.target.value }))
                      }
                      className="w-full border-2 border-gray-300 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-all duration-300"
                      placeholder="Ajouter une note détaillée pour cette livraison..."
                    />
                    
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => saveNote(selectedLivraison.id)}
                      disabled={savingNoteId === selectedLivraison.id}
                      className="mt-4 w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-xl hover:from-blue-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center font-medium transition-all duration-300"
                    >
                      {savingNoteId === selectedLivraison.id ? (
                        <>
                          <Loader2 className="animate-spin h-5 w-5 mr-2" />
                          Sauvegarde en cours...
                        </>
                      ) : (
                        <>
                          <FileText className="w-5 h-5 mr-2" />
                          Sauvegarder la note
                        </>
                      )}
                    </motion.button>
                  </motion.div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        </div>
        
        

        

      
    </>

  );
};

export default AdminLivraisons;