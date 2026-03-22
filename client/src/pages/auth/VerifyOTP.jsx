import React, { useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { verifyOtp, sendOtp } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';

export default function VerifyOTP() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const phone = location.state?.phone || '';
  const [otp, setOtp] = useState(Array(6).fill(''));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const inputs = useRef([]);

  const handleChange = (val, idx) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...otp];
    next[idx] = val;
    setOtp(next);
    if (val && idx < 5) inputs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (e, idx) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      inputs.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    const paste = e.clipboardData.getData('text').slice(0, 6).split('');
    if (paste.every((c) => /\d/.test(c))) {
      setOtp([...paste, ...Array(6 - paste.length).fill('')]);
      inputs.current[Math.min(paste.length, 5)]?.focus();
    }
    e.preventDefault();
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    const code = otp.join('');
    if (code.length < 6) return;
    setLoading(true);
    setError('');
    try {
      const res = await verifyOtp(phone, code);
      login(res.data.token, res.data.user);
      if (!res.data.profileComplete) {
        navigate('/profile-setup');
      } else if (res.data.user.role === 'provider') {
        navigate('/provider');
      } else {
        navigate('/customer');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    try {
      await sendOtp(phone);
      setOtp(Array(6).fill(''));
      inputs.current[0]?.focus();
    } catch {
      setError('Could not resend OTP');
    }
  };

  return (
    <div className="page">
      <div className="login-hero">
        <div className="login-logo">🔐</div>
        <h1>{t('verifyOtp')}</h1>
        <p style={{ marginTop: 6, fontSize: '0.9rem' }}>
          Code sent to <strong style={{ color: 'var(--color-primary)' }}>{phone}</strong>
        </p>
      </div>

      <div className="page-content">
        <form onSubmit={handleVerify}>
          <div className="form-group">
            <label className="form-label">{t('enterOtp')}</label>
            <div className="otp-grid" onPaste={handlePaste}>
              {otp.map((v, i) => (
                <input
                  id={`otp-cell-${i}`}
                  key={i}
                  className="otp-cell form-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={v}
                  ref={(el) => (inputs.current[i] = el)}
                  onChange={(e) => handleChange(e.target.value, i)}
                  onKeyDown={(e) => handleKeyDown(e, i)}
                />
              ))}
            </div>
          </div>

          {error && <p className="text-danger mb-16" style={{ fontSize: '0.85rem' }}>{error}</p>}

          <button id="verify-otp-btn" className="btn btn-primary" type="submit" disabled={loading || otp.join('').length < 6}>
            {loading ? t('loading') : t('verifyOtp')}
          </button>
        </form>

        <div className="mt-16" style={{ textAlign: 'center' }}>
          <button className="btn btn-secondary btn-sm" style={{ width: 'auto' }} onClick={handleResend}>
            {t('resendOtp')}
          </button>
        </div>
      </div>
    </div>
  );
}
