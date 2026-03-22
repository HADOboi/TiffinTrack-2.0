import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import i18n from '../i18n/i18n';

const CustomerNav = () => {
  const { t } = useTranslation();
  return (
    <nav className="bottom-nav">
      <NavLink to="/customer"         end className={({isActive})=>`bottom-nav-item ${isActive?'active':''}`}>
        <span className="bottom-nav-icon">🏠</span>{t('dashboard')}
      </NavLink>
      <NavLink to="/customer/menu"    className={({isActive})=>`bottom-nav-item ${isActive?'active':''}`}>
        <span className="bottom-nav-icon">🍽️</span>{t('menu')}
      </NavLink>
      <NavLink to="/customer/orders"  className={({isActive})=>`bottom-nav-item ${isActive?'active':''}`}>
        <span className="bottom-nav-icon">📦</span>{t('orders')}
      </NavLink>
      <NavLink to="/customer/billing" className={({isActive})=>`bottom-nav-item ${isActive?'active':''}`}>
        <span className="bottom-nav-icon">💰</span>{t('billing')}
      </NavLink>
    </nav>
  );
};

const ProviderNav = () => {
  const { t } = useTranslation();
  return (
    <nav className="bottom-nav">
      <NavLink to="/provider"          end className={({isActive})=>`bottom-nav-item ${isActive?'active':''}`}>
        <span className="bottom-nav-icon">🏠</span>{t('dashboard')}
      </NavLink>
      <NavLink to="/provider/menu"     className={({isActive})=>`bottom-nav-item ${isActive?'active':''}`}>
        <span className="bottom-nav-icon">📋</span>{t('menu')}
      </NavLink>
      <NavLink to="/provider/orders"   className={({isActive})=>`bottom-nav-item ${isActive?'active':''}`}>
        <span className="bottom-nav-icon">📦</span>{t('orders')}
      </NavLink>
      <NavLink to="/provider/kitchen"  className={({isActive})=>`bottom-nav-item ${isActive?'active':''}`}>
        <span className="bottom-nav-icon">🍳</span>{t('kitchenSummary')}
      </NavLink>
      <NavLink to="/provider/billing"  className={({isActive})=>`bottom-nav-item ${isActive?'active':''}`}>
        <span className="bottom-nav-icon">💰</span>{t('billing')}
      </NavLink>
    </nav>
  );
};

export const LanguageToggle = () => {
  const { t } = useTranslation();
  const current = i18n.language;
  const toggle = () => {
    const next = current === 'en' ? 'ml' : 'en';
    i18n.changeLanguage(next);
    localStorage.setItem('tt_lang', next);
  };
  return (
    <button className="btn btn-secondary btn-sm" style={{ width: 'auto' }} onClick={toggle}>
      {current === 'en' ? '🇮🇳 മലയാളം' : '🇬🇧 EN'}
    </button>
  );
};

export const LogoutButton = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <button className="btn btn-secondary btn-sm" style={{ width: 'auto' }} onClick={() => { logout(); navigate('/login'); }}>
      {t('logout')}
    </button>
  );
};

export default function BottomNav() {
  const { user } = useAuth();
  if (!user) return null;
  return user.role === 'provider' ? <ProviderNav /> : <CustomerNav />;
}
