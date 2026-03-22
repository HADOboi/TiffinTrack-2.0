import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { getMyProvider, getMyCustomers, getProviderJoinRequests, respondToJoinRequest } from '../../api/endpoints';
import BottomNav, { LanguageToggle, LogoutButton } from '../../components/BottomNav';

export default function ProviderDashboard() {
  const { t } = useTranslation();
  const qc = useQueryClient();

  const { data: provider } = useQuery({ queryKey: ['provider-me'], queryFn: () => getMyProvider().then(r => r.data) });
  const { data: customers = [] } = useQuery({ queryKey: ['my-customers'], queryFn: () => getMyCustomers().then(r => r.data) });

  const { data: joinRequests = [] } = useQuery({
    queryKey: ['join-requests', provider?._id],
    queryFn: () => getProviderJoinRequests(provider._id).then(r => r.data),
    enabled: !!provider?._id,
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, status }) => respondToJoinRequest(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['join-requests'] });
      qc.invalidateQueries({ queryKey: ['my-customers'] });
    },
  });

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="page">
      <div className="page-header">
        <h2 style={{ flex: 1 }}>👩‍🍳 {provider?.businessName || 'Dashboard'}</h2>
        <LanguageToggle />
        <LogoutButton />
      </div>
      <div className="page-content">

        {/* Stats strip */}
        <div className="summary-grid">
          <div className="summary-stat">
            <h2>{customers.length}</h2>
            <p>{t('customers')}</p>
          </div>
          <div className="summary-stat">
            <h2>{joinRequests.length}</h2>
            <p>{t('joinRequests')}</p>
          </div>
        </div>

        {/* Quick actions */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
          <Link to="/provider/orders"  className="btn btn-secondary">📦 {t('orders')} today</Link>
          <Link to="/provider/kitchen" className="btn btn-secondary">🍳 {t('kitchenSummary')}</Link>
          <Link to="/provider/route"   className="btn btn-secondary">🗺️ {t('deliveryRoute')}</Link>
          <Link to="/provider/menu"    className="btn btn-secondary">📋 {t('menu')}</Link>
        </div>

        {/* Pending join requests */}
        {joinRequests.length > 0 && (
          <>
            <h3 className="mb-8">🔔 {t('joinRequests')}</h3>
            {joinRequests.map(req => (
              <div key={req._id} className="card card--highlight">
                <div className="flex-between mb-8">
                  <h3>{req.customerId?.userId?.name || 'New customer'}</h3>
                  <span className="badge badge-pending">{t('pending')}</span>
                </div>
                <p>{req.customerId?.userId?.phone}</p>
                {req.address?.text && <p className="mt-8 text-muted">📍 {req.address.text}</p>}
                {req.message && <p className="mt-8">💬 {req.message}</p>}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 12 }}>
                  <button id={`reject-${req._id}`} className="btn btn-secondary"
                    onClick={() => respondMutation.mutate({ id: req._id, status: 'rejected' })}>
                    ✕ {t('reject')}
                  </button>
                  <button id={`accept-${req._id}`} className="btn btn-success"
                    onClick={() => respondMutation.mutate({ id: req._id, status: 'accepted' })}>
                    ✓ {t('accept')}
                  </button>
                </div>
              </div>
            ))}
          </>
        )}

        {/* Customer list */}
        <h3 className="mb-8">{t('customers')}</h3>
        {customers.length === 0 ? (
          <div className="card"><p>No customers yet. Share your profile so people can join.</p></div>
        ) : (
          customers.map(c => (
            <div key={c._id} className="card">
              <div className="flex-between">
                <div>
                  <h3>{c.userId?.name}</h3>
                  <p className="mt-8">{c.userId?.phone}</p>
                </div>
                <a href={`https://wa.me/${c.userId?.phone?.replace(/\D/g, '')}?text=${encodeURIComponent('Hi! Your TiffinTrack account is active 🍱')}`}
                  target="_blank" rel="noopener noreferrer" className="btn btn-whatsapp btn-sm" style={{ width: 'auto' }}>
                  WhatsApp
                </a>
              </div>
            </div>
          ))
        )}
      </div>
      <BottomNav />
    </div>
  );
}
