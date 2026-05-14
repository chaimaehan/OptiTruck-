// src/components/AIAssistant.jsx
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Bot, Send, X, Minimize2, Maximize2, MessageSquare, 
  Sparkles, Truck, Package, BarChart3, 
  AlertCircle, Zap, Power, Database, 
  Users, Clock, Loader2, RefreshCw
} from 'lucide-react';
import aiDataService from '../services/aiDataService';

const GOLD_PRIMARY = '#AA9766';
const GOLD_DARK = '#8A7A52';
const GOLD_LIGHT = '#D4C8A8';
const GOLD_BG = '#F8F5EB';

const AIAssistant = ({ userRole, userName, onDisable, key }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [contextData, setContextData] = useState({
    stats: null,
    livraisons: null,
    produits: null,
    chauffeurs: null,
    camions: null,
    commandes: null,
    clients: null
  });
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Réinitialiser l'assistant quand l'utilisateur change
  useEffect(() => {
    // Réinitialiser tous les états
    setIsOpen(false);
    setIsMinimized(false);
    setMessages([]);
    setInput('');
    setIsTyping(false);
    setContextData({
      stats: null,
      livraisons: null,
      produits: null,
      chauffeurs: null,
      camions: null,
      commandes: null,
      clients: null
    });
    // Recharger les données
    loadAllData();
  }, [userRole, userName]); // Se déclenche quand l'utilisateur change

  const loadAllData = async (showRefreshMessage = false) => {
    if (showRefreshMessage) {
      setIsRefreshing(true);
    } else {
      setIsLoading(true);
    }
    
    try {
      // Mettre à jour le token dans le service
      const token = localStorage.getItem('token');
      if (token) {
        // Réinitialiser le token dans le service
        aiDataService.token = token;
      }
      
      const data = await aiDataService.getAllData();
      setContextData(data);

      if (!showRefreshMessage && messages.length === 0) {
        const welcomeMessage = getWelcomeMessage(userName, data);
        setMessages([{
          id: 1,
          type: 'bot',
          content: welcomeMessage,
          timestamp: new Date(),
          actions: ['📦 Voir livraisons', '📊 Voir stocks', '👨‍✈️ Voir chauffeurs', '📈 Statistiques', '❓ Aide']
        }]);
      } else if (showRefreshMessage) {
        const refreshMessage = {
          id: messages.length + 1,
          type: 'bot',
          content: "✅Données actualisées\n\nLes informations ont été mises à jour avec succès.",
          timestamp: new Date(),
          actions: ['📦 Voir livraisons', '📊 Voir stocks', '📈 Statistiques']
        };
        setMessages(prev => [...prev, refreshMessage]);
      }
    } catch (error) {
      console.error('Erreur chargement données:', error);
      if (messages.length === 0) {
        setMessages([{
          id: 1,
          type: 'bot',
          content: "👋 Bonjour ! Je suis l'assistant IA d'OptiTruck.\n\nComment puis-je vous aider aujourd'hui ?",
          timestamp: new Date(),
          actions: ['❓ Aide', '🔄 Rafraîchir']
        }]);
      }
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const getWelcomeMessage = (name, data) => {
    const alertMessages = [];
    if (data.produits?.lowStockCount > 0) {
      alertMessages.push(`⚠️ ${data.produits.lowStockCount} produit(s) en stock faible`);
    }
    if (data.livraisons?.pending > 0) {
      alertMessages.push(`📦 ${data.livraisons.pending} livraison(s) en attente`);
    }

    const alertText = alertMessages.length > 0 
      ? `\n\n🔔 Alertes :\n${alertMessages.map(m => `• ${m}`).join('\n')}`
      : '\n\n✅ Tout est en ordre';

    return `👋 Bonjour ${name || 'cher utilisateur'} ! Je suis l'assistant IA d'OptiTruck.

📊 Résumé du jour :
• 🚚 ${data.livraisons?.today || 0} livraison(s) prévue(s) aujourd'hui
• ✅ ${data.livraisons?.completed || 0} déjà complétée(s)
• 👨‍✈️ ${data.chauffeurs?.active || 0} chauffeur(s) actif(s)
• 🚛 ${data.camions?.disponible || 0} camion(s) disponible(s)
${alertText}

Comment puis-je vous aider aujourd'hui ?`;
  };

  const generateResponse = async (userMessage) => {
    const message = userMessage.toLowerCase();
    
    if (message.includes('livraison') || message.includes('tournée')) {
      const livraisons = contextData.livraisons;
      if (!livraisons) return { content: "❌ Désolé, je n'arrive pas à accéder aux données des livraisons.", actions: ['🔄 Rafraîchir'] };
      
      let response = `📦 État des livraisons\n\n`;
      response += `📊 Statistiques :\n`;
      response += `• Total : ${livraisons.total} livraison(s)\n`;
      response += `• Aujourd'hui : ${livraisons.today}\n`;
      response += `• Complétées : ${livraisons.completed}\n`;
      response += `• En attente : ${livraisons.pending}\n`;
      
      return { content: response, actions: ['✅ Marquer livrée', '🗺️ Voir carte', '🔄 Rafraîchir'] };
    }
    
    if (message.includes('stock') || message.includes('produit')) {
      const produits = contextData.produits;
      if (!produits) return { content: "❌ Désolé, je n'arrive pas à accéder aux données des stocks.", actions: ['🔄 Rafraîchir'] };
      
      let response = `📊 Gestion des stocks\n\n`;
      response += `📦 Inventaire :\n`;
      response += `• Total produits : ${produits.total}\n`;
      response += `• Stock faible : ${produits.lowStockCount}\n`;
      
      if (produits.lowStockCount > 0) {
        response += `\n⚠️  Produits à réapprovisionner :\n`;
        produits.lowStockProducts?.forEach(p => {
          response += `• ${p.produit} : ${p.quantite_disponible} unités\n`;
        });
      }
      
      return { content: response, actions: ['📦 Voir produits', '📝 Commander', '🔄 Rafraîchir'] };
    }
    
    if (message.includes('chauffeur') || message.includes('équipe')) {
      const chauffeurs = contextData.chauffeurs;
      if (!chauffeurs) return { content: "❌ Désolé, je n'arrive pas à accéder aux données des chauffeurs.", actions: ['🔄 Rafraîchir'] };
      
      let response = `👨‍✈️ Gestion des chauffeurs\n\n`;
      response += `👥 Effectif :\n`;
      response += `• Total : ${chauffeurs.total} chauffeur(s)\n`;
      response += `• Actifs : ${chauffeurs.active}\n`;
      response += `• Inactifs : ${chauffeurs.inactive}\n`;
      
      return { content: response, actions: ['➕ Ajouter chauffeur', '📋 Voir planning', '🔄 Rafraîchir'] };
    }
    
    if (message.includes('statistiques') || message.includes('dashboard')) {
      let response = `📈 Tableau de bord - Performances\n\n`;
      response += `🎯 Indicateurs clés :\n`;
      response += `• 👨‍✈️ Chauffeurs : ${contextData.chauffeurs?.total || 0}\n`;
      response += `• 🚛 Camions : ${contextData.camions?.total || 0}\n`;
      response += `• 📦 Livraisons en cours : ${contextData.livraisons?.pending || 0}\n`;
      response += `• ✅ Complétées : ${contextData.livraisons?.completed || 0}\n`;
      response += `• 📋 Commandes : ${contextData.commandes?.total || 0}\n`;
      
      return { content: response, actions: ['📊 Voir dashboard', '📄 Rapport PDF', '🔄 Rafraîchir'] };
    }
    
    if (message.includes('aide') || message === '?') {
      return {
        content: `🤖 Aide - Commandes disponibles

📦 Livraisons : "Voir les livraisons"
📊 Stocks : "Voir les stocks"
👨‍✈️ Chauffeurs : "Liste des chauffeurs"
📈 Statistiques : "Statistiques"
🔄 Rafraîchir : "Rafraîchir"

Que souhaitez-vous faire ?`,
        actions: ['📦 Livraisons', '📊 Stocks', '👨‍✈️ Chauffeurs', '📈 Stats', '🔄 Rafraîchir']
      };
    }
    
    if (message.includes('rafraîchir') || message.includes('actualiser')) {
      await loadAllData(true);
      return { content: null, actions: [] };
    }
    
    return {
      content: `🤖 Assistant OptiTruck

Je n'ai pas bien compris votre demande. Voici ce que je peux faire :

📦 Livraisons - État des livraisons
📊 Stocks - Gestion des stocks
👨‍✈️ Chauffeurs - Équipe de livraison
📈 Statistiques - Performances

Que souhaitez-vous faire ?`,
      actions: ['📦 Livraisons', '📊 Stocks', '👨‍✈️ Chauffeurs', '📈 Stats', '❓ Aide']
    };
  };

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const userMessage = {
      id: messages.length + 1,
      type: 'user',
      content: input,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, userMessage]);
    const userInput = input;
    setInput('');
    setIsTyping(true);
    
    setTimeout(async () => {
      const response = await generateResponse(userInput);
      
      if (response.content) {
        const botMessage = {
          id: messages.length + 2,
          type: 'bot',
          content: response.content,
          actions: response.actions,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, botMessage]);
      }
      setIsTyping(false);
    }, 600);
  };

  const handleActionClick = (action) => {
    const cleanAction = action.replace(/[📦📊👨‍✈️🚛📋👥📈❓🔄✅🗺️➕🔧🔍]/g, '').trim();
    setInput(cleanAction);
    setTimeout(() => handleSend(), 100);
  };

  const handleRefresh = async () => {
    await loadAllData(true);
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  const pathname = window.location.pathname;
  if (pathname === '/login' || pathname === '/' || pathname === '/logout') {
    return null;
  }

  return (
    <>
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            key="ai-button"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsOpen(true)}
            className="fixed bottom-6 right-6 z-50 p-4 rounded-full shadow-xl flex items-center justify-center group"
            style={{ background: GOLD_PRIMARY }}
          >
            <Bot className="w-6 h-6 text-white" />
            {(contextData.produits?.lowStockCount > 0 || contextData.livraisons?.pending > 0) && (
              <span className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
            )}
            <span className="absolute bottom-full right-0 mb-2 px-2 py-1 text-xs text-white bg-gray-800 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
              Assistant AI
            </span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="ai-chat"
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className={`fixed bottom-6 right-6 z-50 bg-white rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all duration-300 ${
              isMinimized ? 'w-80 h-14' : 'w-[520px] h-[680px]'
            }`}
            style={{ border: `1px solid ${GOLD_LIGHT}` }}
          >
            <div 
              className="px-4 py-3 flex items-center justify-between cursor-pointer"
              style={{ background: GOLD_PRIMARY }}
              onClick={() => setIsMinimized(!isMinimized)}
            >
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h3 className="font-semibold text-white">Assistant IA OptiTruck</h3>
                  <p className="text-xs text-white/80">
                    {isLoading ? 'Chargement...' : `${contextData.chauffeurs?.active || 0} chauffeurs • ${contextData.camions?.disponible || 0} camions`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRefresh();
                  }}
                  className="text-white/80 hover:text-white transition-colors"
                  title="Rafraîchir"
                  disabled={isRefreshing}
                >
                  <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (window.confirm('Voulez-vous désactiver l\'assistant AI ?')) {
                      setIsOpen(false);
                      if (onDisable) onDisable();
                    }
                  }}
                  className="text-white/80 hover:text-white transition-colors"
                  title="Désactiver"
                >
                  <Power className="w-4 h-4" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMinimized(!isMinimized);
                  }}
                  className="text-white/80 hover:text-white transition-colors"
                >
                  {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen(false);
                  }}
                  className="text-white/80 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {!isMinimized && (
              <>
                <div className="flex-1 overflow-y-auto p-4 space-y-4" style={{ background: GOLD_BG }}>
                  {isLoading ? (
                    <div className="flex justify-center items-center h-full">
                      <div className="text-center">
                        <Loader2 className="animate-spin w-8 h-8 mx-auto mb-2" style={{ color: GOLD_PRIMARY }} />
                        <p className="text-sm" style={{ color: GOLD_PRIMARY }}>Chargement de vos données...</p>
                      </div>
                    </div>
                  ) : (
                    messages.map((message) => (
                      <motion.div
                        key={message.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-2 ${
                            message.type === 'user'
                              ? 'text-white'
                              : 'bg-white border'
                          }`}
                          style={
                            message.type === 'user'
                              ? { background: GOLD_PRIMARY }
                              : { borderColor: GOLD_LIGHT }
                          }
                        >
                          <div className="whitespace-pre-wrap text-sm">
                            {message.content.split('\n').map((line, i) => (
                              <React.Fragment key={i}>
                                {line}
                                {i < message.content.split('\n').length - 1 && <br />}
                              </React.Fragment>
                            ))}
                          </div>
                          
                          {message.actions && message.actions.length > 0 && (
                            <div className="flex flex-wrap gap-2 mt-3">
                              {message.actions.map((action, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => handleActionClick(action)}
                                  className="px-2 py-1 text-xs rounded-full transition-colors hover:opacity-80"
                                  style={{ background: GOLD_BG, color: GOLD_PRIMARY }}
                                >
                                  {action}
                                </button>
                              ))}
                            </div>
                          )}
                          
                          <div className="text-xs mt-1 opacity-50">
                            {formatTime(message.timestamp)}
                          </div>
                        </div>
                      </motion.div>
                    ))
                  )}
                  
                  {isTyping && (
                    <div className="flex justify-start">
                      <div className="bg-white border rounded-2xl px-4 py-2" style={{ borderColor: GOLD_LIGHT }}>
                        <div className="flex gap-1">
                          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div ref={messagesEndRef} />
                </div>

                <div className="px-4 py-2 border-t" style={{ borderColor: GOLD_LIGHT, background: '#fff' }}>
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    <button onClick={() => handleActionClick('Voir les livraisons')} className="px-3 py-1.5 text-xs rounded-full flex items-center gap-1 whitespace-nowrap transition-colors hover:opacity-80" style={{ background: GOLD_BG, color: GOLD_PRIMARY }}>
                      <Truck className="w-3 h-3" /> Livraisons
                    </button>
                    <button onClick={() => handleActionClick('Voir les stocks')} className="px-3 py-1.5 text-xs rounded-full flex items-center gap-1 whitespace-nowrap transition-colors hover:opacity-80" style={{ background: GOLD_BG, color: GOLD_PRIMARY }}>
                      <Package className="w-3 h-3" /> Stocks
                    </button>
                    <button onClick={() => handleActionClick('Liste des chauffeurs')} className="px-3 py-1.5 text-xs rounded-full flex items-center gap-1 whitespace-nowrap transition-colors hover:opacity-80" style={{ background: GOLD_BG, color: GOLD_PRIMARY }}>
                      <Users className="w-3 h-3" /> Chauffeurs
                    </button>
                    <button onClick={() => handleActionClick('Statistiques')} className="px-3 py-1.5 text-xs rounded-full flex items-center gap-1 whitespace-nowrap transition-colors hover:opacity-80" style={{ background: GOLD_BG, color: GOLD_PRIMARY }}>
                      <BarChart3 className="w-3 h-3" /> Stats
                    </button>
                    <button onClick={() => handleActionClick('Aide')} className="px-3 py-1.5 text-xs rounded-full flex items-center gap-1 whitespace-nowrap transition-colors hover:opacity-80" style={{ background: GOLD_BG, color: GOLD_PRIMARY }}>
                      <MessageSquare className="w-3 h-3" /> Aide
                    </button>
                  </div>
                </div>

                <div className="p-4 border-t" style={{ borderColor: GOLD_LIGHT, background: '#fff' }}>
                  <div className="flex gap-2">
                    <input
                      ref={inputRef}
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                      placeholder="Posez votre question..."
                      className="flex-1 px-4 py-2 border rounded-xl focus:outline-none focus:ring-2 transition-all"
                      style={{ borderColor: GOLD_LIGHT, focusRing: GOLD_PRIMARY }}
                    />
                    <button
                      onClick={handleSend}
                      disabled={!input.trim() || isTyping}
                      className="p-2 rounded-xl transition-all hover:shadow-md disabled:opacity-50"
                      style={{ background: GOLD_PRIMARY, color: '#fff' }}
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                  <div className="text-xs text-center mt-2 flex items-center justify-center gap-2" style={{ color: GOLD_LIGHT }}>
                    <Database className="w-3 h-3" />
                    Données en temps réel
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default AIAssistant;