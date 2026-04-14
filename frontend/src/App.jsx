import React, { useState, useEffect } from 'react';
import Login from './Login';
import { Search, TrendingUp, Package, DollarSign, BarChart3, Target, Globe, AlertCircle, RefreshCw, Download, Star, PieChart as PieIcon, Activity } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';

const App = () => {
  // ============================================
  // AUTH STATES
  // ============================================
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  // ============================================
  // EXISTING STATES
  // ============================================
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchingAPI, setFetchingAPI] = useState(false);
  const [apiMessage, setApiMessage] = useState('');
  const [activeTab, setActiveTab] = useState('search');
  const [analytics, setAnalytics] = useState(null);
  const [predictionForm, setPredictionForm] = useState({
    brand: 'Dell',
    processor: 'Intel i5',
    ram: 8,
    storage_gb: 512,
    platform: 'Amazon',
    customerPrice: ''
  });
  const [prediction, setPrediction] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);

  // ============================================
  // NEW: DASHBOARD STATE (for 3 new tabs)
  // Pulls from existing /api/dashboard endpoint
  // ============================================
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(null);

  // ============================================
  // AUTH CHECK
  // ============================================
  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    
    if (token && user) {
      fetch('http://localhost:5000/api/auth/verify', {
        headers: { 'Authorization': `Bearer ${token}` }
      })
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setIsAuthenticated(true);
          setCurrentUser(JSON.parse(user));
        } else {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        }
        setAuthLoading(false);
      })
      .catch(() => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setAuthLoading(false);
      });
    } else {
      setAuthLoading(false);
    }
  }, []);
  useEffect(() => {
  if (isAuthenticated) {
    fetchAnalytics();
  }
}, [isAuthenticated]);

  const handleLoginSuccess = (user) => {
    setIsAuthenticated(true);
    setCurrentUser(user);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    setCurrentUser(null);
  };

  // ============================================
  // FETCH ANALYTICS - ONLY WHEN AUTHENTICATED
  // ============================================
  // ADD THIS new useEffect — put it right after your existing useEffects
// This auto-fetches every 10 seconds when user is authenticated

useEffect(() => {
  if (!isAuthenticated) return;

  // Auto-fetch all platforms every 10 seconds
  const autoRefreshInterval = setInterval(async () => {
    try {
      console.log('🔄 Auto-refreshing from all platforms...');
      const response = await fetch(
        'http://localhost:5000/api/fetch-laptops?query=laptop&limit=10'
      );
      const data = await response.json();
      
      if (data.success) {
        setApiMessage(`🔄 Auto-refreshed: ${data.count} new products added at ${new Date().toLocaleTimeString()}`);
        await fetchAnalytics(); // refresh charts automatically
      }
    } catch (error) {
      console.error('Auto-refresh error:', error);
    }
  }, 1800000); // 10 seconds

  // Cleanup on logout or unmount
  return () => clearInterval(autoRefreshInterval);

}, [isAuthenticated]);

  const fetchAnalytics = async () => {
    try {
      const res = await fetch('http://localhost:5000/api/analytics/overview');
      const data = await res.json();
      if (data.success) {
        setAnalytics(data);
      }
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    }
  };

  // ============================================
  // NEW: FETCH DASHBOARD DATA
  // Calls existing /api/dashboard — NO backend changes
  // ============================================
  const fetchDashboardData = async () => {
    setDashboardLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/dashboard');
      const data = await res.json();
      if (!data.error) {
        setDashboardData(data);
        setLastRefreshed(new Date().toLocaleTimeString());
      }
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setDashboardLoading(false);
    }
  };

  // ============================================
  // FETCH LAPTOPS - UPDATED TO REFRESH ALL CHARTS
  // ============================================
  const handleFetchLaptops = async () => {
    setFetchingAPI(true);
    setApiMessage('');
    try {
      const response = await fetch('http://localhost:5000/api/fetch-laptops?query=laptop&limit=10');
      const data = await response.json();

      if (data.success) {
        setApiMessage(`✅ Success! Fetched ${data.count} laptops from E-Commerce API and saved to database.`);
        
        // ✅ REFRESH ALL CHARTS AUTOMATICALLY
        await fetchAnalytics();
        await fetchDashboardData();
        
        if (searchQuery) {
          handleSearch();
        }
      } else {
        setApiMessage('❌ Failed to fetch laptops. Please check API key.');
      }
    } catch (error) {
      console.error('Error fetching laptops:', error);
      setApiMessage('❌ Error connecting to API. Make sure backend is running.');
    } finally {
      setFetchingAPI(false);
    }
  };

  // ============================================
  // EXISTING FUNCTIONS
  // ============================================
  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      alert('Please enter a product name to search (e.g., Dell, HP, Lenovo)');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`http://localhost:5000/api/search?query=${encodeURIComponent(searchQuery)}`);
      const data = await response.json();

      setSearchResults(data);
      if (data.length === 0) {
        alert(`No results found for "${searchQuery}". Try: Dell, HP, Lenovo, Asus`);
      } else {
        setActiveTab('results');
      }
    } catch (error) {
      console.error('Error searching:', error);
      alert('Error connecting to server. Make sure backend is running on http://localhost:5000');
    } finally {
      setLoading(false);
    }
  };

  const selectProductForPricing = (product) => {
    const realPrice = parseFloat(product.price) || 0;

    setSelectedProduct(product);
    setPredictionForm({
      brand: product.brand || 'Dell',
      processor: product.processor || 'Intel i5',
      ram: parseInt(product.ram) || 8,
      storage_gb: parseInt(product.storage) || 512,
      platform: product.platform || 'Amazon',
      customerPrice: ''
    });
    setPrediction(null);
    setActiveTab('predict');
  };

  const handlePredict = async () => {
    setLoading(true);
    try {
      const response = await fetch('http://localhost:5000/api/predict-price', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...predictionForm,
          originalPrice: selectedProduct?.price || 50000
        })
      });
      const data = await response.json();

      if (data.success) {
        setPrediction(data.predictions);
      } else {
        alert(data.message || 'Unable to generate price recommendation. Please try selecting a product from search results.');
        setPrediction(null);
      }
    } catch (error) {
      console.error('Error predicting price:', error);
      alert('Error predicting price. Make sure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const COLORS = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899'];

  const priceRange = prediction ? {
    min: Math.round(prediction.original_product_price * 0.5).toLocaleString(),
    max: Math.round(prediction.original_product_price * 1.5).toLocaleString(),
    orig: prediction.original_product_price.toLocaleString()
  } : null;

  // ============================================
  // AUTH LOADING SCREEN
  // ============================================
  if (authLoading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        fontSize: '24px',
        color: 'white',
        fontWeight: 'bold'
      }}>
        Loading...
      </div>
    );
  }

  // ============================================
  // NOT AUTHENTICATED - SHOW LOGIN
  // ============================================
  if (!isAuthenticated) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  // ============================================
  // AUTHENTICATED - SHOW DASHBOARD
  // ============================================
  return (
    <div className="app-container">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        body {
          font-family: 'Plus Jakarta Sans', sans-serif;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          min-height: 100vh;
        }
        .app-container {
          min-height: 100vh;
          padding: 2rem;
        }
        .user-header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          padding: 15px 30px;
          color: white;
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
          border-radius: 12px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        }
        .logout-btn {
          background: rgba(255,255,255,0.2);
          border: 2px solid white;
          color: white;
          padding: 10px 20px;
          border-radius: 8px;
          cursor: pointer;
          font-weight: bold;
          font-size: 14px;
          transition: all 0.3s;
        }
        .logout-btn:hover {
          background: rgba(255,255,255,0.3);
        }
        .header {
          text-align: center;
          margin-bottom: 3rem;
          animation: fadeInDown 0.8s ease-out;
        }
        .header h1 {
          font-size: 3rem;
          font-weight: 800;
          color: white;
          margin-bottom: 0.5rem;
          text-shadow: 0 4px 20px rgba(0,0,0,0.3);
          letter-spacing: -1px;
        }
        .header p {
          font-size: 1.1rem;
          color: rgba(255,255,255,0.9);
          font-weight: 500;
        }
        .nav-tabs {
          display: flex;
          gap: 1rem;
          justify-content: center;
          margin-bottom: 2rem;
          flex-wrap: wrap;
          animation: fadeIn 0.8s ease-out 0.2s backwards;
        }
        .tab-button {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.875rem 1.5rem;
          background: rgba(255,255,255,0.15);
          backdrop-filter: blur(10px);
          border: 2px solid rgba(255,255,255,0.2);
          border-radius: 12px;
          color: white;
          font-size: 0.95rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        .tab-button:hover {
          background: rgba(255,255,255,0.25);
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(0,0,0,0.2);
        }
        .tab-button.active {
          background: white;
          color: #667eea;
          border-color: white;
          box-shadow: 0 8px 30px rgba(255,255,255,0.3);
        }
        .content-card {
          background: white;
          border-radius: 24px;
          padding: 2.5rem;
          box-shadow: 0 20px 60px rgba(0,0,0,0.3);
          animation: fadeInUp 0.8s ease-out 0.3s backwards;
          max-width: 1400px;
          margin: 0 auto;
        }
        .api-fetch-section {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          border-radius: 16px;
          padding: 2rem;
          margin-bottom: 2rem;
          color: white;
        }
        .api-fetch-section h3 {
          font-size: 1.5rem;
          font-weight: 700;
          margin-bottom: 1rem;
        }
        .fetch-button {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 1rem 2rem;
          background: white;
          color: #059669;
          border: none;
          border-radius: 12px;
          font-weight: 700;
          font-size: 1rem;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        .fetch-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(255,255,255,0.4);
        }
        .fetch-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .api-message {
          margin-top: 1rem;
          padding: 1rem;
          background: rgba(255,255,255,0.2);
          border-radius: 8px;
          font-weight: 600;
        }
        .search-section {
          max-width: 700px;
          margin: 0 auto 2rem;
        }
        .search-section h2 {
          font-size: 1.5rem;
          color: #1e293b;
          margin-bottom: 1.5rem;
          font-weight: 700;
        }
        .search-box {
          display: flex;
          gap: 1rem;
          margin-bottom: 1rem;
        }
        .search-input {
          flex: 1;
          padding: 1rem 1.5rem;
          border: 2px solid #e2e8f0;
          border-radius: 12px;
          font-size: 1rem;
          font-family: 'Plus Jakarta Sans', sans-serif;
          transition: all 0.3s ease;
        }
        .search-input:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 4px rgba(102,126,234,0.1);
        }
        .search-button {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 1rem 2rem;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 12px;
          font-weight: 600;
          font-size: 1rem;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        .search-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(102,126,234,0.4);
        }
        .search-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .search-hint {
          font-size: 0.875rem;
          color: #64748b;
          font-style: italic;
          background: #f1f5f9;
          padding: 1rem;
          border-radius: 8px;
          border-left: 4px solid #667eea;
        }
        .product-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 1.5rem;
          margin-top: 2rem;
        }
        .product-card {
          background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
          border: 2px solid #e2e8f0;
          border-radius: 16px;
          padding: 1.5rem;
          transition: all 0.3s ease;
          cursor: pointer;
        }
        .product-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 12px 30px rgba(0,0,0,0.15);
          border-color: #667eea;
        }
        .product-name {
          font-size: 1.1rem;
          font-weight: 700;
          color: #1e293b;
          margin-bottom: 0.75rem;
          line-height: 1.4;
        }
        .product-info {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }
        .info-row {
          display: flex;
          justify-content: space-between;
          font-size: 0.875rem;
        }
        .info-label {
          color: #64748b;
          font-weight: 500;
        }
        .info-value {
          color: #1e293b;
          font-weight: 600;
        }
        .product-price {
          font-size: 1.75rem;
          font-weight: 800;
          color: #667eea;
          margin-top: 1rem;
        }
        .product-platform {
          display: inline-block;
          padding: 0.375rem 0.875rem;
          background: #667eea;
          color: white;
          border-radius: 20px;
          font-size: 0.8rem;
          font-weight: 600;
          margin-top: 0.75rem;
        }
        .price-this-button {
          margin-top: 1rem;
          width: 100%;
          padding: 0.75rem;
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          color: white;
          border: none;
          border-radius: 8px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        .price-this-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 6px 15px rgba(16,185,129,0.4);
        }
        .predictor-section {
          background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
          border-radius: 16px;
          padding: 2rem;
          margin-bottom: 2rem;
        }
        .predictor-section h3 {
          font-size: 1.3rem;
          color: #1e293b;
          margin-bottom: 1.5rem;
          font-weight: 700;
        }
        .customer-input-section {
          background: linear-gradient(135deg, #fef3c7 0%, #fde68a 100%);
          border: 2px solid #f59e0b;
          border-radius: 12px;
          padding: 1.5rem;
          margin-bottom: 1.5rem;
        }
        .customer-input-section h4 {
          font-size: 1.1rem;
          color: #92400e;
          margin-bottom: 0.75rem;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .customer-input-section p {
          font-size: 0.875rem;
          color: #78350f;
          margin-bottom: 1rem;
        }
        .price-range-hint {
          background: rgba(255,255,255,0.5);
          padding: 0.75rem;
          border-radius: 8px;
          font-size: 0.875rem;
          color: #92400e;
          font-weight: 600;
          margin-bottom: 1rem;
        }
        .spec-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 1rem;
          margin-bottom: 1.5rem;
        }
        .spec-input {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        .spec-label {
          font-size: 0.875rem;
          font-weight: 600;
          color: #475569;
        }
        .spec-select, .customer-price-input {
          padding: 0.75rem 1rem;
          border: 2px solid #cbd5e1;
          border-radius: 8px;
          font-size: 0.95rem;
          font-family: 'Plus Jakarta Sans', sans-serif;
          background: white;
          transition: all 0.3s ease;
        }
        .customer-price-input {
          border-color: #f59e0b;
        }
        .spec-select:focus, .customer-price-input:focus {
          outline: none;
          border-color: #667eea;
          box-shadow: 0 0 0 3px rgba(102,126,234,0.1);
        }
        .predict-button {
          padding: 1rem 2.5rem;
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          color: white;
          border: none;
          border-radius: 12px;
          font-weight: 600;
          font-size: 1rem;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        .predict-button:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(16,185,129,0.4);
        }
        .predict-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .predicted-results {
          display: grid;
          gap: 1rem;
          margin-top: 2rem;
        }
        .price-card {
          padding: 1.5rem;
          border-radius: 12px;
          border: 2px solid #e2e8f0;
        }
        .price-card.optimized {
          background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
          color: white;
          border: none;
        }
        .price-card.recommended {
          background: linear-gradient(135deg, #10b981 0%, #059669 100%);
          color: white;
          border: none;
        }
        .price-card.premium {
          background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
          color: white;
          border: none;
        }
        .price-card-label {
          font-size: 0.875rem;
          font-weight: 600;
          opacity: 0.9;
          margin-bottom: 0.5rem;
        }
        .price-card-value {
          font-size: 2rem;
          font-weight: 800;
        }
        .price-card-note {
          font-size: 0.75rem;
          opacity: 0.8;
          margin-top: 0.5rem;
        }
        .formula-display {
          background: rgba(255,255,255,0.2);
          padding: 0.75rem;
          border-radius: 8px;
          font-size: 0.8rem;
          margin-top: 0.75rem;
          font-family: 'Courier New', monospace;
        }
        .market-stats {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
          gap: 1rem;
          margin-top: 1.5rem;
          padding: 1.5rem;
          background: #f8fafc;
          border-radius: 12px;
        }
        .stat-item {
          text-align: center;
        }
        .stat-label {
          font-size: 0.75rem;
          color: #64748b;
          margin-bottom: 0.25rem;
        }
        .stat-value {
          font-size: 1.25rem;
          font-weight: 700;
          color: #1e293b;
        }
        .formulas-section {
          background: #f8fafc;
          padding: 1.5rem;
          border-radius: 12px;
          margin-top: 1.5rem;
        }
        .formulas-section h4 {
          font-size: 1.1rem;
          font-weight: 700;
          color: #1e293b;
          margin-bottom: 1rem;
        }
        .formula-item {
          background: white;
          padding: 1rem;
          border-radius: 8px;
          margin-bottom: 0.75rem;
          font-family: 'Courier New', monospace;
          font-size: 0.875rem;
          border-left: 4px solid #3b82f6;
        }
        .dashboard-grid {
          display: grid;
          gap: 2rem;
        }
        .dashboard-card {
          background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
          border-radius: 16px;
          padding: 2rem;
          border: 2px solid #e2e8f0;
          transition: all 0.3s ease;
        }
        .dashboard-card:hover {
          border-color: #667eea;
          box-shadow: 0 8px 30px rgba(0,0,0,0.1);
        }
        .dashboard-card h3 {
          font-size: 1.3rem;
          color: #1e293b;
          margin-bottom: 1.5rem;
          font-weight: 700;
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }
        .chart-container {
          height: 350px;
        }
        .refresh-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          background: linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%);
          border: 2px solid #bae6fd;
          border-radius: 12px;
          padding: 0.875rem 1.5rem;
          margin-bottom: 2rem;
        }
        .refresh-bar span {
          font-size: 0.875rem;
          color: #0369a1;
          font-weight: 600;
        }
        .refresh-btn {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.625rem 1.25rem;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 8px;
          font-weight: 600;
          font-size: 0.875rem;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        .refresh-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(102,126,234,0.4);
        }
        .refresh-btn:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        .loading-overlay {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 350px;
          color: #64748b;
          font-size: 1rem;
          font-weight: 600;
          gap: 0.75rem;
        }
        @keyframes fadeInDown {
          from { opacity: 0; transform: translateY(-30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .spinning {
          animation: spin 1s linear infinite;
          display: inline-block;
        }
        @media (max-width: 768px) {
          .header h1 { font-size: 2rem; }
          .nav-tabs { flex-direction: column; }
          .content-card { padding: 1.5rem; }
          .product-grid { grid-template-columns: 1fr; }
        }
      `}</style>

      {/* USER HEADER WITH LOGOUT BUTTON */}
      <div className="user-header">
        <div>
          <h3 style={{ margin: 0, fontSize: '20px' }}>Welcome, {currentUser?.ownerName}</h3>
          <p style={{ margin: 0, fontSize: '14px', opacity: 0.9 }}>{currentUser?.shopName}</p>
        </div>
        <button onClick={handleLogout} className="logout-btn">
          Logout
        </button>
      </div>

      {/* HEADER */}
      <div className="header">
        <h1>Dynamic Pricing Intelligence System</h1>
        <p>Exclusive for Laptop Shop Owners - Data-Driven Multi-Platform Price Optimization</p>
      </div>

      {/* NAVIGATION TABS */}
      <div className="nav-tabs">
        <button className={`tab-button ${activeTab === 'search' ? 'active' : ''}`} onClick={() => setActiveTab('search')}>
          <Search size={18} />
          Product Search
        </button>
        <button className={`tab-button ${activeTab === 'predict' ? 'active' : ''}`} onClick={() => setActiveTab('predict')}>
          <DollarSign size={18} />
          Price Recommendation
        </button>
        <button className={`tab-button ${activeTab === 'overview' ? 'active' : ''}`} onClick={() => setActiveTab('overview')}>
          <BarChart3 size={18} />
          Overview
        </button>
        <button className={`tab-button ${activeTab === 'platforms' ? 'active' : ''}`} onClick={() => setActiveTab('platforms')}>
          <Globe size={18} />
          Platforms
        </button>
        <button className={`tab-button ${activeTab === 'brands' ? 'active' : ''}`} onClick={() => setActiveTab('brands')}>
          <Package size={18} />
          Brands
        </button>
        {/* ✅ 3 NEW REAL-TIME DASHBOARD TABS */}
        <button
          className={`tab-button ${activeTab === 'price-intel' ? 'active' : ''}`}
          onClick={() => { setActiveTab('price-intel'); if (!dashboardData) fetchDashboardData(); }}
        >
          <PieIcon size={18} />
          Price Intelligence
        </button>
        <button
          className={`tab-button ${activeTab === 'rating-insights' ? 'active' : ''}`}
          onClick={() => { setActiveTab('rating-insights'); if (!dashboardData) fetchDashboardData(); }}
        >
          <Star size={18} />
          Rating Insights
        </button>
        <button
          className={`tab-button ${activeTab === 'market-pulse' ? 'active' : ''}`}
          onClick={() => { setActiveTab('market-pulse'); if (!dashboardData) fetchDashboardData(); }}
        >
          <Activity size={18} />
          Market Pulse
        </button>
      </div>

      {/* Main Content Card */}
      <div className="content-card">

        {/* SEARCH TAB */}
        {activeTab === 'search' && (
          <>
            <div className="api-fetch-section">
              <h3>🔴 Fetch Real-Time Laptop Data</h3>
              <p style={{marginBottom: '1rem', opacity: 0.9}}>
                Click below to fetch the latest laptop data from E-Commerce API and save to MongoDB database.
              </p>
              <button
                className="fetch-button"
                onClick={handleFetchLaptops}
                disabled={fetchingAPI}
              >
                {fetchingAPI ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" />
                    Fetching...
                  </>
                ) : (
                  <>
                    <Download size={18} />
                    Fetch Laptops
                  </>
                )}
              </button>
              {apiMessage && (
                <div className="api-message">
                  {apiMessage}
                </div>
              )}
            </div>

            <div className="search-section">
              <h2>Search Products</h2>
              <div className="search-box">
                <input
                  type="text"
                  className="search-input"
                  placeholder="Enter product name (e.g., Dell, HP, Lenovo)"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                />
                <button className="search-button" onClick={handleSearch} disabled={loading}>
                  {loading ? 'Searching...' : (
                    <>
                      <Search size={18} />
                      Search
                    </>
                  )}
                </button>
              </div>
              <p className="search-hint">
                <strong>💡 Try:</strong> Dell XPS, HP Pavilion, Lenovo ThinkPad, Asus ROG, i5, 8GB
              </p>
            </div>

            {searchResults.length > 0 && (
              <>
                <h2 style={{marginTop: '2rem', marginBottom: '1rem', fontSize: '1.5rem', fontWeight: 700}}>
                  Search Results ({searchResults.length})
                </h2>
                <div className="product-grid">
                  {searchResults.map((product, index) => (
                    <div key={index} className="product-card">
                      <div className="product-name">{product.product_name}</div>
                      <div className="product-info">
                        <div className="info-row">
                          <span className="info-label">Brand</span>
                          <span className="info-value">{product.brand}</span>
                        </div>
                        <div className="info-row">
                          <span className="info-label">Processor</span>
                          <span className="info-value">{product.processor}</span>
                        </div>
                        <div className="info-row">
                          <span className="info-label">RAM</span>
                          <span className="info-value">{product.ram}</span>
                        </div>
                        <div className="info-row">
                          <span className="info-label">Storage</span>
                          <span className="info-value">{product.storage}</span>
                        </div>
                        <div className="info-row">
                          <span className="info-label">Rating</span>
                          <span className="info-value">⭐ {product.rating}</span>
                        </div>
                      </div>
                      <div className="product-price">₹{product.price.toLocaleString()}</div>
                      <span className="product-platform">{product.platform}</span>
                      <button
                        className="price-this-button"
                        onClick={() => selectProductForPricing(product)}
                      >
                        Price This Product
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {/* PRICE RECOMMENDATION TAB */}
        {activeTab === 'predict' && (
          <>
            <div className="predictor-section">
              <h3><Target size={20} /> Price Recommendation Engine</h3>

              <div className="customer-input-section">
                <h4>
                  <AlertCircle size={18} />
                  Customer Price Specification
                </h4>
                <p>
                  Enter your desired price for this laptop. Our system will create pricing strategies
                  that balance your preference with market profitability.
                </p>

                {priceRange && (
                  <div className="price-range-hint">
                    📊 Valid Range: ₹{priceRange.min} – ₹{priceRange.max}
                    <br/>
                    (50% - 150% of original price: ₹{priceRange.orig})
                  </div>
                )}

                <div className="spec-input">
                  <label className="spec-label">Your Desired Price (₹) *</label>
                  <input
                    type="number"
                    className="customer-price-input"
                    placeholder={priceRange
                      ? `Enter between ₹${priceRange.min} - ₹${priceRange.max}`
                      : 'Select a product first to see valid price range'
                    }
                    value={predictionForm.customerPrice}
                    onChange={(e) => setPredictionForm({...predictionForm, customerPrice: e.target.value})}
                  />
                </div>
              </div>

              <div className="spec-grid">
                <div className="spec-input">
                  <label className="spec-label">Brand</label>
                  <select className="spec-select" value={predictionForm.brand} onChange={(e) => setPredictionForm({...predictionForm, brand: e.target.value})}>
                    {['Dell', 'HP', 'Lenovo', 'Apple', 'Asus', 'Acer', 'MSI', 'Samsung'].map(b => (
                      <option key={b} value={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div className="spec-input">
                  <label className="spec-label">Processor</label>
                  <select className="spec-select" value={predictionForm.processor} onChange={(e) => setPredictionForm({...predictionForm, processor: e.target.value})}>
                    {['Intel i3', 'Intel i5', 'Intel i7', 'Intel i9', 'AMD Ryzen 5', 'AMD Ryzen 7', 'Apple M1', 'Apple M2'].map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div className="spec-input">
                  <label className="spec-label">RAM (GB)</label>
                  <select className="spec-select" value={predictionForm.ram} onChange={(e) => setPredictionForm({...predictionForm, ram: parseInt(e.target.value)})}>
                    {[4, 8, 16, 32].map(r => (
                      <option key={r} value={r}>{r} GB</option>
                    ))}
                  </select>
                </div>
                <div className="spec-input">
                  <label className="spec-label">Storage (GB)</label>
                  <select className="spec-select" value={predictionForm.storage_gb} onChange={(e) => setPredictionForm({...predictionForm, storage_gb: parseInt(e.target.value)})}>
                    {[256, 512, 1024].map(s => (
                      <option key={s} value={s}>{s} GB</option>
                    ))}
                  </select>
                </div>
                <div className="spec-input">
                  <label className="spec-label">Platform</label>
                  <select className="spec-select" value={predictionForm.platform} onChange={(e) => setPredictionForm({...predictionForm, platform: e.target.value})}>
                    {['Amazon', 'Flipkart', 'Walmart', 'eBay'].map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                className="predict-button"
                onClick={handlePredict}
                disabled={loading}
              >
                {loading ? 'Calculating...' : (
                  <>
                    <TrendingUp size={18} />
                    {' '}Get Price Recommendation
                  </>
                )}
              </button>
            </div>

            {prediction && (
              <div className="predicted-results">
                <div className="price-card optimized">
                  <div className="price-card-label">💡 OPTIMIZED PRICE — +2% above base</div>
                  <div className="price-card-value">₹{prediction.optimized_price.toLocaleString()}</div>
                  <div className="price-card-note">Profit Margin: {prediction.optimized_profit}</div>
                  <div className="formula-display">
                    {prediction.formulas?.optimized}
                  </div>
                </div>

                <div className="price-card recommended">
                  <div className="price-card-label">✅ RECOMMENDED PRICE — +4% above base</div>
                  <div className="price-card-value">₹{prediction.recommended_price.toLocaleString()}</div>
                  <div className="price-card-note">Profit Margin: {prediction.recommended_profit}</div>
                  <div className="formula-display">
                    {prediction.formulas?.recommended}
                  </div>
                </div>

                <div className="price-card premium">
                  <div className="price-card-label">👑 PREMIUM PRICE — +6% above base</div>
                  <div className="price-card-value">₹{prediction.premium_price.toLocaleString()}</div>
                  <div className="price-card-note">Profit Margin: {prediction.premium_profit}</div>
                  <div className="formula-display">
                    {prediction.formulas?.premium}
                  </div>
                </div>

                <div className="market-stats">
                  <div className="stat-item">
                    <div className="stat-label">Market Avg</div>
                    <div className="stat-value">₹{prediction.market_avg.toLocaleString()}</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-label">Min Price</div>
                    <div className="stat-value">₹{prediction.market_min.toLocaleString()}</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-label">Max Price</div>
                    <div className="stat-value">₹{prediction.market_max.toLocaleString()}</div>
                  </div>
                  <div className="stat-item">
                    <div className="stat-label">Similar Products</div>
                    <div className="stat-value">{prediction.similar_products_count}</div>
                  </div>
                  {prediction.customer_price > 0 && (
                    <>
                      <div className="stat-item">
                        <div className="stat-label">Your Input</div>
                        <div className="stat-value">₹{prediction.customer_price.toLocaleString()}</div>
                      </div>
                      <div className="stat-item">
                        <div className="stat-label">Your Influence</div>
                        <div className="stat-value">{prediction.customer_influence}</div>
                      </div>
                    </>
                  )}
                </div>

                <div className="formulas-section">
                  <h4>📐 Pricing Formulas Used</h4>
                  <div className="formula-item">
                    <strong>Base Price:</strong> {prediction.formulas?.base}
                  </div>
                  <div className="formula-item">
                    <strong>Optimized:</strong> {prediction.formulas?.optimized}
                  </div>
                  <div className="formula-item">
                    <strong>Recommended:</strong> {prediction.formulas?.recommended}
                  </div>
                  <div className="formula-item">
                    <strong>Premium:</strong> {prediction.formulas?.premium}
                  </div>
                  <div className="formula-item" style={{borderLeftColor: '#10b981'}}>
                    <strong>Context:</strong> {prediction.formulas?.context}
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && analytics && (
          <div className="dashboard-grid">
            <div className="dashboard-card">
              <h3><Globe size={22} /> Platform Distribution</h3>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.platformStats.map(p => ({ name: p._id, value: p.count }))}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.name}: ${entry.value}`}
                      outerRadius={120}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {analytics.platformStats.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="dashboard-card">
              <h3><DollarSign size={22} /> Average Price by Platform</h3>
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.platformStats.map(p => ({ platform: p._id, price: Math.round(p.avgPrice) }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="platform" tick={{fill: '#64748b'}} />
                    <YAxis tick={{fill: '#64748b'}} />
                    <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} contentStyle={{background: '#fff', border: '2px solid #e2e8f0', borderRadius: '8px'}} />
                    <Bar dataKey="price" fill="#3B82F6" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {/* PLATFORMS TAB */}
        {activeTab === 'platforms' && analytics && (
          <div className="dashboard-card">
            <h3><Globe size={22} /> Platform Performance Comparison</h3>
            <div style={{overflowX: 'auto'}}>
              <table style={{width: '100%', borderCollapse: 'collapse'}}>
                <thead>
                  <tr style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white'}}>
                    <th style={{padding: '1rem', textAlign: 'left', borderRadius: '8px 0 0 0'}}>Platform</th>
                    <th style={{padding: '1rem', textAlign: 'right'}}>Products</th>
                    <th style={{padding: '1rem', textAlign: 'right'}}>Avg Price</th>
                    <th style={{padding: '1rem', textAlign: 'right', borderRadius: '0 8px 0 0'}}>Avg Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.platformStats.map((platform, idx) => (
                    <tr key={idx} style={{borderBottom: '1px solid #e2e8f0'}}>
                      <td style={{padding: '1rem', fontWeight: 700, fontSize: '1.1rem'}}>{platform._id}</td>
                      <td style={{padding: '1rem', textAlign: 'right', fontSize: '1.1rem'}}>{platform.count.toLocaleString()}</td>
                      <td style={{padding: '1rem', textAlign: 'right', fontWeight: 700, fontSize: '1.2rem', color: '#10b981'}}>
                        ₹{Math.round(platform.avgPrice).toLocaleString()}
                      </td>
                      <td style={{padding: '1rem', textAlign: 'right', fontWeight: 700, fontSize: '1.1rem', color: '#f59e0b'}}>
                        ⭐ {platform.avgRating.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* BRANDS TAB */}
        {activeTab === 'brands' && analytics && (
          <div className="dashboard-card">
            <h3><Package size={22} /> Top Brands Analysis</h3>
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={analytics.brandStats
                    .filter(b => b._id && b._id.toLowerCase() !== 'unknown' && b._id.trim() !== '')
                    .map(b => {
                      let brandName = b._id;
                      if (brandName.toLowerCase().includes('hp')) {
                        brandName = 'HP';
                      }
                      return { brand: brandName, products: b.count, avgPrice: Math.round(b.avgPrice) };
                    })
                    .reduce((acc, curr) => {
                      const existing = acc.find(item => item.brand === curr.brand);
                      if (existing) {
                        existing.products += curr.products;
                        existing.avgPrice = Math.round((existing.avgPrice + curr.avgPrice) / 2);
                      } else {
                        acc.push(curr);
                      }
                      return acc;
                    }, [])
                    .sort((a, b) => b.products - a.products)
                    .slice(0, 10)
                  } 
                  layout="vertical"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" tick={{fill: '#64748b'}} />
                  <YAxis dataKey="brand" type="category" width={100} tick={{fill: '#64748b'}} />
                  <Tooltip contentStyle={{background: '#fff', border: '2px solid #e2e8f0', borderRadius: '8px'}} />
                  <Legend />
                  <Bar dataKey="products" fill="#3B82F6" name="Products" radius={[0, 8, 8, 0]} />
                  <Bar dataKey="avgPrice" fill="#10B981" name="Avg Price (₹)" radius={[0, 8, 8, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* NEW TAB 1 — PRICE INTELLIGENCE                               */}
        {/* Data: dashboardData.priceCategories + platformAnalytics      */}
        {/* API: GET /api/dashboard (already exists, no backend changes)  */}
        {/* Updates live on every "Fetch Laptops" or manual Refresh Now  */}
        {/* ============================================================ */}
        {activeTab === 'price-intel' && (
          <div className="dashboard-grid">
            <div className="refresh-bar">
              <span>📡 Live from MongoDB &nbsp;|&nbsp; Last refreshed: {lastRefreshed || '—'}</span>
              <button className="refresh-btn" onClick={fetchDashboardData} disabled={dashboardLoading}>
                <RefreshCw size={15} style={dashboardLoading ? {animation: 'spin 1s linear infinite'} : {}} />
                {dashboardLoading ? 'Refreshing...' : 'Refresh Now'}
              </button>
            </div>

            {/* Chart A: Price Category Donut */}
            <div className="dashboard-card">
              <h3><PieIcon size={22} /> Price Category Breakdown</h3>
              {dashboardLoading ? (
                <div className="loading-overlay">
                  <RefreshCw size={20} style={{animation: 'spin 1s linear infinite'}} />
                  Loading...
                </div>
              ) : dashboardData?.priceCategories ? (
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dashboardData.priceCategories.filter(c => c.count > 0)}
                        cx="50%"
                        cy="50%"
                        outerRadius={130}
                        innerRadius={55}
                        dataKey="count"
                        nameKey="category"
                        label={({ category, count, percent }) =>
                          `${category.split('(')[0].trim()}: ${(percent * 100).toFixed(0)}%`
                        }
                        labelLine={true}
                      >
                        {dashboardData.priceCategories.map((entry, index) => (
                          <Cell key={`pc-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value, name, props) => [`${value} products`, props.payload.category]}
                        contentStyle={{background: '#fff', border: '2px solid #e2e8f0', borderRadius: '8px'}}
                      />
                      <Legend formatter={(value, entry) => entry.payload.category} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="loading-overlay">No data — fetch laptops first.</div>
              )}
            </div>

            
          </div>
        )}

        {/* ============================================================ */}
        {/* NEW TAB 2 — RATING INSIGHTS                                  */}
        {/* Data: dashboardData.ratingVsPrice + brandDistribution        */}
        {/* API: GET /api/dashboard (already exists, no backend changes)  */}
        {/* Updates live on every "Fetch Laptops" or manual Refresh Now  */}
        {/* ============================================================ */}
        {activeTab === 'rating-insights' && (
          <div className="dashboard-grid">
            <div className="refresh-bar">
              <span>📡 Live from MongoDB &nbsp;|&nbsp; Last refreshed: {lastRefreshed || '—'}</span>
              <button className="refresh-btn" onClick={fetchDashboardData} disabled={dashboardLoading}>
                <RefreshCw size={15} style={dashboardLoading ? {animation: 'spin 1s linear infinite'} : {}} />
                {dashboardLoading ? 'Refreshing...' : 'Refresh Now'}
              </button>
            </div>

            {/* Chart A: Rating vs Price Scatter */}
            <div className="dashboard-card">
              <h3><Star size={22} /> Rating vs Price Scatter</h3>
              {dashboardLoading ? (
                <div className="loading-overlay">
                  <RefreshCw size={20} style={{animation: 'spin 1s linear infinite'}} />
                  Loading...
                </div>
              ) : dashboardData?.ratingVsPrice ? (
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <ScatterChart margin={{top: 20, right: 20, bottom: 30, left: 40}}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="rating"
                        type="number"
                        name="Rating"
                        domain={[0, 5]}
                        tick={{fill: '#64748b'}}
                        label={{ value: 'Rating (out of 5)', position: 'insideBottom', offset: -10, fill: '#64748b' }}
                      />
                      <YAxis
                        dataKey="price"
                        type="number"
                        name="Price"
                        tick={{fill: '#64748b'}}
                        tickFormatter={v => `₹${(v/1000).toFixed(0)}k`}
                        label={{ value: 'Price (₹)', angle: -90, position: 'insideLeft', dx: -10, fill: '#64748b' }}
                      />
                      <Tooltip
                        cursor={{ strokeDasharray: '3 3' }}
                        formatter={(value, name) =>
                          name === 'Price' ? [`₹${value.toLocaleString()}`, 'Price'] : [value, 'Rating']
                        }
                        contentStyle={{background: '#fff', border: '2px solid #e2e8f0', borderRadius: '8px'}}
                      />
                      <Scatter data={dashboardData.ratingVsPrice} fill="#667eea" fillOpacity={0.6} />
                    </ScatterChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="loading-overlay">No data — fetch laptops first.</div>
              )}
            </div>

            {/* Chart B: Brand Distribution Pie */}
            <div className="dashboard-card">
              <h3><Package size={22} /> Brand Distribution in Market</h3>
              {dashboardLoading ? (
                <div className="loading-overlay">
                  <RefreshCw size={20} style={{animation: 'spin 1s linear infinite'}} />
                  Loading...
                </div>
              ) : dashboardData?.brandDistribution ? (
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dashboardData.brandDistribution}
                        cx="50%"
                        cy="50%"
                        outerRadius={130}
                        dataKey="value"
                        nameKey="brand"
                        label={({ brand, value }) => `${brand}: ${value}`}
                        labelLine={true}
                      >
                        {dashboardData.brandDistribution.map((entry, index) => (
                          <Cell key={`bd-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value, name, props) => [`${value} products`, props.payload.brand]}
                        contentStyle={{background: '#fff', border: '2px solid #e2e8f0', borderRadius: '8px'}}
                      />
                      <Legend formatter={(value, entry) => entry.payload.brand} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="loading-overlay">No data — fetch laptops first.</div>
              )}
            </div>
          </div>
        )}

        {/* ============================================================ */}
        {/* NEW TAB 3 — MARKET PULSE                                     */}
        {/* Data: dashboardData.priceComparison + segmentAnalysis        */}
        {/* API: GET /api/dashboard (already exists, no backend changes)  */}
        {/* Updates live on every "Fetch Laptops" or manual Refresh Now  */}
        {/* ============================================================ */}
        {activeTab === 'market-pulse' && (
          <div className="dashboard-grid">
            <div className="refresh-bar">
              <span>📡 Live from MongoDB &nbsp;|&nbsp; Last refreshed: {lastRefreshed || '—'}</span>
              <button className="refresh-btn" onClick={fetchDashboardData} disabled={dashboardLoading}>
                <RefreshCw size={15} style={dashboardLoading ? {animation: 'spin 1s linear infinite'} : {}} />
                {dashboardLoading ? 'Refreshing...' : 'Refresh Now'}
              </button>
            </div>

            {/* Chart A: Cross-Platform Price Trend (Line) */}
            <div className="dashboard-card">
              <h3><Activity size={22} /> Cross-Platform Price Trend</h3>
              {dashboardLoading ? (
                <div className="loading-overlay">
                  <RefreshCw size={20} style={{animation: 'spin 1s linear infinite'}} />
                  Loading...
                </div>
              ) : dashboardData?.priceComparison && dashboardData.priceComparison.length > 0 ? (
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dashboardData.priceComparison} margin={{top: 10, right: 10, bottom: 50, left: 10}}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis
                        dataKey="index"
                        tick={{fill: '#64748b'}}
                        label={{ value: 'Product Index', position: 'insideBottom', offset: -40, fill: '#64748b' }}
                      />
                      <YAxis
                        tick={{fill: '#64748b'}}
                        tickFormatter={v => `₹${(v/1000).toFixed(0)}k`}
                      />
                      <Tooltip
                        formatter={(value, name) => value != null ? [`₹${value.toLocaleString()}`, name] : ['N/A', name]}
                        contentStyle={{background: '#fff', border: '2px solid #e2e8f0', borderRadius: '8px'}}
                      />
                      <Legend />
                      {Object.keys(dashboardData.priceComparison[0])
                        .filter(k => k !== 'index')
                        .map((platform, idx) => (
                          <Line
                            key={platform}
                            type="monotone"
                            dataKey={platform}
                            stroke={COLORS[idx % COLORS.length]}
                            strokeWidth={2}
                            dot={false}
                            connectNulls={false}
                          />
                        ))
                      }
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="loading-overlay">No data — fetch laptops first.</div>
              )}
            </div>

            {/* Chart B: Market Segment Radar */}
            <div className="dashboard-card">
              <h3><BarChart3 size={22} /> Market Segment Price Map</h3>
              {dashboardLoading ? (
                <div className="loading-overlay">
                  <RefreshCw size={20} style={{animation: 'spin 1s linear infinite'}} />
                  Loading...
                </div>
              ) : dashboardData?.segmentAnalysis ? (
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={dashboardData.segmentAnalysis} cx="50%" cy="55%" outerRadius={100}>
                      <PolarGrid stroke="#e2e8f0" />
                      <PolarAngleAxis dataKey="segment" tick={{fill: '#64748b', fontSize: 11}} tickLine={false} />
                      <PolarRadiusAxis
                        angle={30}
                        domain={[0, Math.max(...dashboardData.segmentAnalysis.map(s => s.avg_price)) * 1.15]}
                        tickFormatter={v => `₹${(v/1000).toFixed(0)}k`}
                        tick={{fill: '#94a3b8', fontSize: 11}}
                      />
                      <Radar
                        name="Avg Price (₹)"
                        dataKey="avg_price"
                        stroke="#667eea"
                        fill="#667eea"
                        fillOpacity={0.35}
                        strokeWidth={2}
                      />
                      <Tooltip
                        formatter={value => [`₹${value.toLocaleString()}`, 'Avg Price']}
                        contentStyle={{background: '#fff', border: '2px solid #e2e8f0', borderRadius: '8px'}}
                      />
                      <Legend />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="loading-overlay">No data — fetch laptops first.</div>
              )}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default App;