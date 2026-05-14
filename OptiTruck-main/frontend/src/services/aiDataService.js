// src/services/aiDataService.js
import axios from 'axios';

const API_BASE_URL = 'http://localhost/OptiTruck/backend/controllers';

class AIDataService {
  getToken() {
    return localStorage.getItem('token');
  }

  getHeaders() {
    const token = this.getToken();
    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    };
  }

  async getLivraisons() {
    try {
      const token = this.getToken();
      if (!token) return { total: 0, today: 0, completed: 0, pending: 0 };
      
      const response = await axios.get(`${API_BASE_URL}/adminLivraisons/livraisons.php`, {
        headers: this.getHeaders()
      });
      const deliveries = response.data;
      const today = new Date().toISOString().split('T')[0];
      
      return {
        total: deliveries.length,
        today: deliveries.filter(d => d.completed_at?.startsWith(today) || d.date_livraison?.startsWith(today)).length,
        completed: deliveries.filter(d => d.livree).length,
        pending: deliveries.filter(d => !d.livree).length,
      };
    } catch (error) {
      console.error('Erreur récupération livraisons:', error);
      return { total: 0, today: 0, completed: 0, pending: 0 };
    }
  }

  async getProduits() {
    try {
      const token = this.getToken();
      if (!token) return { total: 0, lowStockCount: 0, lowStockProducts: [] };
      
      const response = await axios.get(`${API_BASE_URL}/gestionProduits/produits.php`, {
        headers: this.getHeaders()
      });
      const products = response.data;
      const lowStockProducts = products.filter(p => p.quantite_disponible <= p.quantite_minimale);
      
      return {
        total: products.length,
        lowStockCount: lowStockProducts.length,
        lowStockProducts: lowStockProducts.slice(0, 5)
      };
    } catch (error) {
      console.error('Erreur récupération produits:', error);
      return { total: 0, lowStockCount: 0, lowStockProducts: [] };
    }
  }

  async getChauffeurs() {
    try {
      const token = this.getToken();
      if (!token) return { total: 0, active: 0, inactive: 0 };
      
      const response = await axios.get(`${API_BASE_URL}/driverManagement/chauffeurs.php`, {
        headers: this.getHeaders()
      });
      const drivers = response.data;
      const activeDrivers = drivers.filter(d => d.statut === 'actif');
      
      return {
        total: drivers.length,
        active: activeDrivers.length,
        inactive: drivers.length - activeDrivers.length,
      };
    } catch (error) {
      console.error('Erreur récupération chauffeurs:', error);
      return { total: 0, active: 0, inactive: 0 };
    }
  }

  async getCamions() {
    try {
      const token = this.getToken();
      if (!token) return { total: 0, disponible: 0, enRoute: 0, maintenance: 0 };
      
      const response = await axios.get(`${API_BASE_URL}/truckManagement/trucks.php`, {
        headers: this.getHeaders()
      });
      const trucks = response.data;
      
      return {
        total: trucks.length,
        disponible: trucks.filter(t => t.statut === 'disponible').length,
        enRoute: trucks.filter(t => t.statut === 'en_route').length,
        maintenance: trucks.filter(t => t.statut === 'maintenance').length,
      };
    } catch (error) {
      console.error('Erreur récupération camions:', error);
      return { total: 0, disponible: 0, enRoute: 0, maintenance: 0 };
    }
  }

  async getCommandes() {
    try {
      const token = this.getToken();
      if (!token) return { total: 0, today: 0 };
      
      const response = await axios.get(`${API_BASE_URL}/orderManagement/commandes.php`, {
        headers: this.getHeaders()
      });
      const orders = response.data;
      
      return {
        total: orders.length,
        today: orders.filter(o => o.date_commande === new Date().toISOString().split('T')[0]).length,
      };
    } catch (error) {
      console.error('Erreur récupération commandes:', error);
      return { total: 0, today: 0 };
    }
  }

  async getAllData() {
    const [livraisons, produits, chauffeurs, camions, commandes] = await Promise.all([
      this.getLivraisons(),
      this.getProduits(),
      this.getChauffeurs(),
      this.getCamions(),
      this.getCommandes()
    ]);

    return {
      livraisons,
      produits,
      chauffeurs,
      camions,
      commandes,
      lastUpdate: new Date().toISOString()
    };
  }
}

export default new AIDataService();