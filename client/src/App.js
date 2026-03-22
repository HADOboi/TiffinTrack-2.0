import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { useTranslation } from 'react-i18next';

// Auth pages
import Login from './pages/auth/Login';
import VerifyOTP from './pages/auth/VerifyOTP';
import ProfileSetup from './pages/auth/ProfileSetup';

// Customer pages
import CustomerDashboard from './pages/customer/CustomerDashboard';
import CustomerMenu from './pages/customer/CustomerMenu';
import CustomerOrders from './pages/customer/CustomerOrders';
import CustomerBilling from './pages/customer/CustomerBilling';
import Providers from './pages/customer/Providers';

// Provider pages
import ProviderDashboard from './pages/provider/ProviderDashboard';
import MenuEditor from './pages/provider/MenuEditor';
import ProviderOrders from './pages/provider/ProviderOrders';
import KitchenSummary from './pages/provider/KitchenSummary';
import DeliveryRoute from './pages/provider/DeliveryRoute';
import ProviderBilling from './pages/provider/ProviderBilling';

const ProtectedRoute = ({ children, role }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="spinner-wrap"><div className="spinner" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'pending') return <Navigate to="/profile-setup" replace />;
  if (role && user.role !== role) return <Navigate to="/" replace />;
  return children;
};

const HomeRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return <div className="spinner-wrap"><div className="spinner" /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'pending') return <Navigate to="/profile-setup" replace />;
  if (user.role === 'provider') return <Navigate to="/provider" replace />;
  return <Navigate to="/customer" replace />;
};

function App() {
  const { t } = useTranslation();
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showInstall, setShowInstall] = useState(false);

  useEffect(() => {
    const onOnline  = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online',  onOnline);
    window.addEventListener('offline', onOffline);

    const onInstallPrompt = (e) => { e.preventDefault(); setInstallPrompt(e); setShowInstall(true); };
    window.addEventListener('beforeinstallprompt', onInstallPrompt);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    setShowInstall(false);
  };

  return (
    <BrowserRouter>
      {isOffline && <div className="offline-banner">📡 {t('offlineMode')}</div>}

      {showInstall && (
        <div className="install-prompt">
          <span style={{ fontSize: '1.5rem' }}>🍱</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{t('installApp')}</div>
            <div className="text-muted">TiffinTrack PWA</div>
          </div>
          <button className="btn btn-primary btn-sm" style={{ width: 'auto' }} onClick={handleInstall}>Install</button>
          <button className="btn btn-secondary btn-sm" style={{ width: 'auto' }} onClick={() => setShowInstall(false)}>✕</button>
        </div>
      )}

      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<Login />} />
        <Route path="/verify-otp" element={<VerifyOTP />} />
        <Route path="/profile-setup" element={<ProfileSetup />} />

        {/* Customer */}
        <Route path="/customer" element={<ProtectedRoute role="customer"><CustomerDashboard /></ProtectedRoute>} />
        <Route path="/customer/menu" element={<ProtectedRoute role="customer"><CustomerMenu /></ProtectedRoute>} />
        <Route path="/customer/orders" element={<ProtectedRoute role="customer"><CustomerOrders /></ProtectedRoute>} />
        <Route path="/customer/billing" element={<ProtectedRoute role="customer"><CustomerBilling /></ProtectedRoute>} />
        <Route path="/customer/providers" element={<ProtectedRoute role="customer"><Providers /></ProtectedRoute>} />

        {/* Provider */}
        <Route path="/provider" element={<ProtectedRoute role="provider"><ProviderDashboard /></ProtectedRoute>} />
        <Route path="/provider/menu" element={<ProtectedRoute role="provider"><MenuEditor /></ProtectedRoute>} />
        <Route path="/provider/orders" element={<ProtectedRoute role="provider"><ProviderOrders /></ProtectedRoute>} />
        <Route path="/provider/kitchen" element={<ProtectedRoute role="provider"><KitchenSummary /></ProtectedRoute>} />
        <Route path="/provider/route" element={<ProtectedRoute role="provider"><DeliveryRoute /></ProtectedRoute>} />
        <Route path="/provider/billing" element={<ProtectedRoute role="provider"><ProviderBilling /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
