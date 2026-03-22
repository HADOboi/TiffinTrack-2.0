import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { completeProfile, reverseGeocode } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import MapPicker from '../../components/MapPicker';

export default function ProfileSetup() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { updateUser } = useAuth();

  const [role, setRole] = useState('');
  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [cutoffTime, setCutoffTime] = useState('21:00');
  const [address, setAddress] = useState({ text: '', lat: 0, lng: 0 });
  const [language, setLanguage] = useState('en');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!role || !name) return;
    setLoading(true);
    setError('');
    try {
      const payload = { role, name, language };
      if (role === 'provider') {
        payload.businessName = businessName;
        payload.cutoffTime = cutoffTime;
        payload.address = address;
      }
      const res = await completeProfile(payload);
      updateUser({ ...res.data.user });
      navigate(role === 'provider' ? '/provider' : '/customer');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="login-hero">
        <div className="login-logo">👤</div>
        <h1>Setup Profile</h1>
        <p style={{ marginTop: 6 }}>Just a few details to get started</p>
      </div>

      <div className="page-content">
        <form onSubmit={handleSubmit}>
          {/* Role selection */}
          <div className="form-group">
            <label className="form-label">{t('role')}</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {[
                { value: 'provider', emoji: '👩‍🍳', label: t('provider') },
                { value: 'customer', emoji: '🍽️', label: t('customer') },
              ].map((r) => (
                <button
                  key={r.value}
                  id={`role-${r.value}`}
                  type="button"
                  className="btn btn-secondary"
                  style={{
                    flexDirection: 'column', gap: 6, padding: '18px 10px', border: role === r.value ? '2px solid var(--color-primary)' : undefined,
                    color: role === r.value ? 'var(--color-primary)' : undefined,
                  }}
                  onClick={() => setRole(r.value)}
                >
                  <span style={{ fontSize: '1.8rem' }}>{r.emoji}</span>
                  <span style={{ fontSize: '0.78rem' }}>{r.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">{t('name')}</label>
            <input id="name-input" className="form-input" placeholder="Your full name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>

          {role === 'provider' && (
            <>
              <div className="form-group">
                <label className="form-label">{t('businessName')}</label>
                <input id="business-name-input" className="form-input" placeholder="e.g. Amma's Kitchen" value={businessName} onChange={(e) => setBusinessName(e.target.value)} required />
              </div>
              <div className="form-group">
                <label className="form-label">{t('cutoffTime')}</label>
                <input className="form-input" type="time" value={cutoffTime} onChange={(e) => setCutoffTime(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">{t('address')} (Pin on Map)</label>
                <MapPicker onLocationSelect={async (ll) => {
                  const txt = await reverseGeocode(ll.lat, ll.lng);
                  setAddress({ lat: ll.lat, lng: ll.lng, text: txt });
                }} />
                <input className="form-input mt-8" placeholder="Address..." value={address.text} 
                  onChange={e => setAddress(a => ({ ...a, text: e.target.value }))} required />
              </div>
            </>
          )}

          <div className="form-group">
            <label className="form-label">{t('language')}</label>
            <select id="language-select" className="form-select" value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="en">{t('english')}</option>
              <option value="ml">{t('malayalam')}</option>
            </select>
          </div>

          {error && <p className="text-danger mb-16" style={{ fontSize: '0.85rem' }}>{error}</p>}

          <button id="profile-submit-btn" className="btn btn-primary" type="submit" disabled={!role || !name || loading}>
            {loading ? t('loading') : t('save')}
          </button>
        </form>
      </div>
    </div>
  );
}
