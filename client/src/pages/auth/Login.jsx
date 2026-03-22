import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { sendOtp } from '../../api/endpoints';

export default function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSend = async (e) => {
    e.preventDefault();
    setError('');
    let cleaned = phone.trim();
    if (!cleaned) return;
    
    if (/^\d{10}$/.test(cleaned)) {
      cleaned = '+91' + cleaned;
    } else if (!/^\+91\d{10}$/.test(cleaned)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setLoading(true);
    try {
      await sendOtp(cleaned);
      navigate('/verify-otp', { state: { phone: cleaned } });
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="login-hero">
        <div className="login-logo">🍱</div>
        <h1>{t('appName')}</h1>
        <p style={{ marginTop: 6, color: '#c44e00', fontWeight: 500 }}>{t('tagline')}</p>
      </div>

      <div className="page-content">
        <form onSubmit={handleSend}>
          <div className="form-group">
            <label className="form-label">{t('phone')}</label>
            <input
              id="phone-input"
              className="form-input"
              type="tel"
              placeholder="+919876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          {error && <p className="text-danger mb-16" style={{ fontSize: '0.85rem' }}>{error}</p>}

          <button id="send-otp-btn" className="btn btn-primary" type="submit" disabled={loading}>
            {loading ? t('loading') : t('sendOtp')}
          </button>
        </form>

        <p className="text-muted mt-16" style={{ textAlign: 'center', fontSize: '0.78rem' }}>
          OTP will be sent to your number. In dev mode, check the server console.
        </p>
      </div>
    </div>
  );
}
