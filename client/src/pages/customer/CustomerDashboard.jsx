import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { getMyCustomer, getMyOrders } from '../../api/endpoints';
import BottomNav, { LanguageToggle, LogoutButton } from '../../components/BottomNav';

export default function CustomerDashboard() {
  const { t } = useTranslation();
  const { data: customerData } = useQuery({ queryKey: ['customer-me'], queryFn: () => getMyCustomer().then(r => r.data) });
  const { data: orders = [] } = useQuery({ queryKey: ['my-orders'], queryFn: () => getMyOrders().then(r => r.data) });

  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = (() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); })();
  const todayOrder = orders.find(o => o.date === today && o.status !== 'cancelled');
  const tomorrowOrder = orders.find(o => o.date === tomorrow && o.status !== 'cancelled');

  const providers = customerData?.providerIds || [];

  return (
    <div className="page">
      <div className="page-header">
        <h2 style={{ flex: 1 }}>🏠 {t('dashboard')}</h2>
        <LanguageToggle />
        <LogoutButton />
      </div>

      <div className="page-content">
        {/* Providers list */}
        {providers.length > 0 ? (
          <>
            <div className="flex-between mb-8">
              <h3>My Providers</h3>
              <Link to="/customer/providers" className="btn btn-secondary btn-sm" style={{ width: 'auto' }}>+ Explore</Link>
            </div>
            {providers.map(provider => (
              <div key={provider._id} className="card card--highlight">
                <div className="flex-between">
                  <div>
                    <h3 style={{ fontSize: '1.2rem' }}>👩‍🍳 {provider.businessName}</h3>
                    <p className="text-muted mt-8">{provider.address?.text || 'Home cook'}</p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--color-primary)' }}>
                      ★ {provider.rating?.toFixed(1) || '—'}
                    </div>
                    <p>Cutoff: {provider.cutoffTime}</p>
                  </div>
                </div>
              </div>
            ))}
          </>
        ) : (
          <div className="card">
            <h3>No providers yet</h3>
            <p className="mt-8">Browse and join a home cook near you.</p>
            <Link to="/customer/providers" className="btn btn-primary mt-16">{t('joinProvider')}</Link>
          </div>
        )}

        {/* Today's order */}
        <h3 className="mb-8">{t('today')} — {today}</h3>
        <div className="card">
          {todayOrder ? (
            <div className="flex-between">
              <div>
                <span className={`badge badge-${todayOrder.status}`}>{t(todayOrder.status)}</span>
                <p className="mt-8">₹{todayOrder.totalAmount} • {todayOrder.baseMealQuantity} meal{todayOrder.baseMealQuantity > 1 ? 's' : ''}</p>
              </div>
              <Link to="/customer/orders" className="btn btn-secondary btn-sm" style={{ width: 'auto' }}>View</Link>
            </div>
          ) : (
            <div className="flex-between">
              <p>No order for today</p>
              <Link to="/customer/menu" className="btn btn-primary btn-sm" style={{ width: 'auto' }}>{t('placeOrder')}</Link>
            </div>
          )}
        </div>

        {/* Tomorrow's order */}
        <h3 className="mb-8">{t('tomorrow')} — {tomorrow}</h3>
        <div className="card">
          {tomorrowOrder ? (
            <div className="flex-between">
              <div>
                <span className={`badge badge-${tomorrowOrder.status}`}>{t(tomorrowOrder.status)}</span>
                <p className="mt-8">₹{tomorrowOrder.totalAmount}</p>
              </div>
              <Link to="/customer/orders" className="btn btn-secondary btn-sm" style={{ width: 'auto' }}>View</Link>
            </div>
          ) : (
            <div className="flex-between">
              <p>Order for tomorrow?</p>
              <Link to="/customer/menu" className="btn btn-primary btn-sm" style={{ width: 'auto' }}>{t('placeOrder')}</Link>
            </div>
          )}
        </div>

        {/* Quick links */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 8 }}>
          <Link to="/customer/orders"  className="btn btn-secondary">📦 {t('orders')}</Link>
          <Link to="/customer/billing" className="btn btn-secondary">💰 {t('billing')}</Link>
        </div>
      </div>
      <BottomNav />
    </div>
  );
}
