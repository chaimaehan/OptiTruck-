// src/App.jsx - Supprimer les imports non utilisés et la fonction enableAIAssistant
import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './i18n';
import i18n from 'i18next';

// Pages
import Login from './pages/login';
import AdminDashboard from './pages/AdminDashboard';
import ChauffeurDashboard from './pages/ChauffeurDashboard';
import DriverManagement from './pages/DriverManagement';
import DeliveryPlanning from './pages/DeliveryPlanning';
import TruckManagement from './pages/TruckManagement';
import OrderImport from './pages/OrderImport';
import RouteMap from './pages/RouteMap';
import StockManagement from './pages/StockManagement';
import ClientManagement from './pages/ClientManagement';
import OrderManagement from './pages/OrderManagement';
import AdminLivraisons from './pages/AdminLivraisons';
import GestionProduits from './pages/GestionProduits';
import LandingPage from './pages/LandingPage';
import Logout from './pages/logout';
import SettingsPage from './pages/Settings';
import AIAssistant from './components/AIAssistant';
import Register from './pages/Register';
import DriverEvaluation from './pages/DriverEvaluation';
import Communications from './pages/Communications';
import TeamChat from './pages/TeamChat';
import QRScanner from './pages/QRScanner';
const PrivateRoute = ({ children, allowedRoles }) => {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));
  if (!token || !user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const App = () => {
  const [user, setUser] = useState(null);
  const [showAIAssistant, setShowAIAssistant] = useState(true);

  useEffect(() => {
    const u = localStorage.getItem('user');
    if (u) setUser(JSON.parse(u));

    const savedSettings = JSON.parse(localStorage.getItem('appSettings')) || {};
    applyTheme(savedSettings.theme || 'light');
    applyLanguage(savedSettings.language || 'fr');
    
    const aiDisabled = localStorage.getItem('aiAssistantDisabled') === 'true';
    setShowAIAssistant(!aiDisabled);
  }, []);

  const applyTheme = (t) => {
    const root = document.documentElement;
    if (t === 'dark') {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
    } else if (t === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.classList.toggle('dark', prefersDark);
      root.style.colorScheme = prefersDark ? 'dark' : 'light';
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
    }
  };

  const applyLanguage = (lang) => {
    i18n.changeLanguage(lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  };

  const handleSettingsChange = (newSettings) => {
    applyTheme(newSettings.theme);
    applyLanguage(newSettings.language);
  };

  const handleLogin = (userData) => {
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.clear();
    setUser(null);
  };

  const disableAIAssistant = () => {
    localStorage.setItem('aiAssistantDisabled', 'true');
    setShowAIAssistant(false);
  };

  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : '/chauffeur'} /> : <Login onLogin={handleLogin} />} />
        <Route path="/logout" element={<Logout />} />
        <Route path="/register" element={<Register />} />
        <Route path="/admin" element={<PrivateRoute allowedRoles={['admin']}><AdminDashboard user={user} onLogout={handleLogout} /></PrivateRoute>} />
        <Route path="/chauffeur" element={<PrivateRoute allowedRoles={['chauffeur']}><ChauffeurDashboard user={user} onLogout={handleLogout} /></PrivateRoute>} />
        <Route path="/drivers" element={<PrivateRoute allowedRoles={['admin']}><DriverManagement user={user} onLogout={handleLogout} /></PrivateRoute>} />
        <Route path="/planning" element={<PrivateRoute allowedRoles={['admin']}><DeliveryPlanning user={user} onLogout={handleLogout} /></PrivateRoute>} />
        <Route path="/trucks" element={<PrivateRoute allowedRoles={['admin']}><TruckManagement user={user} onLogout={handleLogout} /></PrivateRoute>} />
        <Route path="/orders" element={<PrivateRoute allowedRoles={['admin']}><OrderImport user={user} onLogout={handleLogout} /></PrivateRoute>} />
        <Route path="/routes" element={<PrivateRoute allowedRoles={['chauffeur']}><RouteMap user={user} onLogout={handleLogout} /></PrivateRoute>} />
        <Route path="/stocks" element={<PrivateRoute allowedRoles={['admin']}><StockManagement user={user} onLogout={handleLogout} /></PrivateRoute>} />
        <Route path="/produits" element={<PrivateRoute allowedRoles={['admin']}><GestionProduits user={user} onLogout={handleLogout} /></PrivateRoute>} />
        <Route path="/clients" element={<PrivateRoute allowedRoles={['admin']}><ClientManagement user={user} onLogout={handleLogout} /></PrivateRoute>} />
        <Route path="/commandes" element={<PrivateRoute allowedRoles={['admin']}><OrderManagement user={user} onLogout={handleLogout} /></PrivateRoute>} />
        <Route path="/livraisons" element={<PrivateRoute allowedRoles={['admin']}><AdminLivraisons user={user} onLogout={handleLogout} /></PrivateRoute>} />
        <Route path="/settings" element={<PrivateRoute allowedRoles={['admin']}><SettingsPage user={user} onLogout={handleLogout} onSettingsChange={handleSettingsChange} /></PrivateRoute>} /><Route path="/evaluations" element={<PrivateRoute allowedRoles={['admin']}><DriverEvaluation user={user} onLogout={handleLogout} /></PrivateRoute>} />
<Route path="/qr-scanner" element={<PrivateRoute allowedRoles={['chauffeur']}><QRScanner user={user} onLogout={handleLogout} /></PrivateRoute>} />
        <Route path="/communications" element={<PrivateRoute allowedRoles={['admin']}><Communications user={user} onLogout={handleLogout} /></PrivateRoute>} />
        <Route path="/unauthorized" element={<div className="p-8 text-center text-red-500">Accès non autorisé</div>} />
        <Route path="*" element={<div className="p-8 text-center text-gray-500">Page non trouvée</div>} />
        <Route path="/chat" element={<PrivateRoute allowedRoles={['admin', 'chauffeur']}><TeamChat user={user} onLogout={handleLogout} /></PrivateRoute>} />
      </Routes>

      {showAIAssistant && user && (
        <AIAssistant 
          userRole={user?.role}
          userName={user?.name}
          onDisable={disableAIAssistant}
        />
      )}
    </Router>
  );
};

export default App;