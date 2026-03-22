import React, { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getProviders, getProviderPublic, applyToProvider, reverseGeocode } from '../../api/endpoints';
import BottomNav from '../../components/BottomNav';
import MapPicker from '../../components/MapPicker';

export default function Providers() {
  const { t } = useTranslation();
  const [selected, setSelected] = useState(null);
  const [address, setAddress] = useState({ text: '', lat: 0, lng: 0, landmark: '' });
  const [message, setMessage] = useState('');
  const [feedback, setFeedback] = useState('');

  const { data: providers = [], isLoading } = useQuery({
    queryKey: ['providers'],
    queryFn: () => getProviders().then(r => r.data),
  });

  const { data: profile } = useQuery({
    queryKey: ['provider-profile', selected?._id],
    queryFn: () => getProviderPublic(selected._id).then(r => r.data),
    enabled: !!selected,
  });

  const applyMutation = useMutation({
    mutationFn: applyToProvider,
    onSuccess: () => setFeedback(t('requestSent')),
    onError: (err) => setFeedback(err.response?.data?.message || 'Failed to send request'),
  });

  const handleApply = () => {
    applyMutation.mutate({ providerId: selected._id, address, message });
  };

  if (selected) {
    return (
      <div className="page">
        <div className="page-header">
          <button className="btn btn-secondary btn-sm" style={{ width: 'auto' }} onClick={() => { setSelected(null); setFeedback(''); }}>← Back</button>
          <h2 style={{ flex: 1 }}>{selected.businessName}</h2>
        </div>
        <div className="page-content">
          {profile ? (
            <>
              <div className="card card--highlight">
                <h3>👩‍🍳 {profile.provider.businessName}</h3>
                <p className="mt-8">{profile.provider.description || 'Home-cooked Kerala meals'}</p>
                <div className="mt-8 flex-gap">
                  <span>📍 {profile.provider.address?.text || '—'}</span>
                  <span>★ {profile.provider.rating?.toFixed(1) || '—'}</span>
                </div>
                <p className="mt-8 text-muted">Cutoff: {profile.provider.cutoffTime} | Radius: {profile.provider.deliveryRadius}km</p>
              </div>

              {profile.tomorrowMenu && (
                <div className="card">
                  <h3>🍛 Tomorrow's Menu</h3>
                  <p className="mt-8">{profile.tomorrowMenu.baseMeal.name} — ₹{profile.tomorrowMenu.baseMeal.price}</p>
                  {profile.tomorrowMenu.extras?.length > 0 && (
                    <p className="text-muted mt-8">+{profile.tomorrowMenu.extras.length} extras</p>
                  )}
                </div>
              )}

              {!feedback ? (
                <div className="card">
                  <h3 className="mb-16">{t('requestToJoin')}</h3>
                  <div className="form-group">
                    <label className="form-label">{t('address')} (Pin on Map)</label>
                    <MapPicker defaultCenter={profile.provider.address?.lat ? [profile.provider.address.lat, profile.provider.address.lng] : undefined} onLocationSelect={async (ll) => {
                      const txt = await reverseGeocode(ll.lat, ll.lng);
                      setAddress(a => ({ ...a, lat: ll.lat, lng: ll.lng, text: txt }));
                    }} />
                    <input className="form-input mt-8" placeholder="Your delivery address" value={address.text}
                      onChange={e => setAddress(a => ({ ...a, text: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Landmark</label>
                    <input className="form-input" placeholder="Near..." value={address.landmark}
                      onChange={e => setAddress(a => ({ ...a, landmark: e.target.value }))} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Message (optional)</label>
                    <textarea className="form-textarea" placeholder="Hi, I'd like to order from you..." value={message}
                      onChange={e => setMessage(e.target.value)} />
                  </div>
                  <button id="apply-btn" className="btn btn-primary" onClick={handleApply} disabled={!address.text || applyMutation.isPending}>
                    {applyMutation.isPending ? t('loading') : t('requestToJoin')}
                  </button>
                </div>
              ) : (
                <div className="card card--highlight">
                  <h3>✅ {feedback}</h3>
                  <p className="mt-8">Wait for the provider to accept your request.</p>
                </div>
              )}
            </>
          ) : (
            <div className="spinner-wrap"><div className="spinner" /></div>
          )}
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-header"><h2>🔍 {t('searchProviders')}</h2></div>
      <div className="page-content">
        {isLoading && <div className="spinner-wrap"><div className="spinner" /></div>}
        {!isLoading && providers.length === 0 && <div className="card"><p>No providers found yet.</p></div>}
        {providers.map(p => (
          <div key={p._id} className="card" style={{ cursor: 'pointer' }} onClick={() => setSelected(p)}>
            <div className="flex-between">
              <div>
                <h3>👩‍🍳 {p.businessName}</h3>
                <p className="mt-8">{p.address?.text || '—'}</p>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ color: 'var(--color-primary)', fontWeight: 700 }}>★ {p.rating?.toFixed(1) || '—'}</span>
                <p>{p.deliveryRadius}km radius</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      <BottomNav />
    </div>
  );
}
