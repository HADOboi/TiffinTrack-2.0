import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getProviderMenu, upsertProviderMenu } from '../../api/endpoints';
import BottomNav from '../../components/BottomNav';

const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };

const defaultExtra = () => ({ name: '', description: '', price: '', category: 'veg', available: true });

export default function MenuEditor() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [date, setDate] = useState(tomorrow());
  const [baseMeal, setBaseMeal] = useState({ name: '', description: '', price: '', available: true });
  const [extras, setExtras] = useState([]);
  const [notes, setNotes] = useState('');
  const [feedback, setFeedback] = useState('');

  const { data: menu, isLoading } = useQuery({
    queryKey: ['provider-menu', date],
    queryFn: () => getProviderMenu(date).then(r => r.data).catch(() => null),
  });

  useEffect(() => {
    if (menu) {
      setBaseMeal({ ...menu.baseMeal, price: String(menu.baseMeal.price) });
      setExtras(menu.extras.map(e => ({ ...e, price: String(e.price) })));
      setNotes(menu.notes || '');
    } else {
      setBaseMeal({ name: '', description: '', price: '', available: true });
      setExtras([]);
      setNotes('');
    }
  }, [menu]);

  const saveMutation = useMutation({
    mutationFn: upsertProviderMenu,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['provider-menu', date] });
      setFeedback('Menu saved!');
    },
    onError: (err) => setFeedback(err.response?.data?.message || 'Failed to save menu'),
  });

  const addExtra = () => setExtras(e => [...e, defaultExtra()]);
  const removeExtra = (i) => setExtras(e => e.filter((_, idx) => idx !== i));
  const updateExtra = (i, key, val) => setExtras(e => e.map((ex, idx) => idx === i ? { ...ex, [key]: val } : ex));

  const handleSave = () => {
    saveMutation.mutate({
      date,
      baseMeal: { ...baseMeal, price: parseFloat(baseMeal.price) },
      extras: extras.map(e => ({ ...e, price: parseFloat(e.price) })),
      notes,
    });
  };

  return (
    <div className="page">
      <div className="page-header"><h2>📋 {t('menu')} Editor</h2></div>
      <div className="page-content">
        <div className="form-group">
          <label className="form-label">{t('date')}</label>
          <input className="form-input" type="date" value={date} min={new Date().toISOString().slice(0,10)}
            onChange={e => { setDate(e.target.value); setFeedback(''); }} />
        </div>

        {isLoading && <div className="spinner-wrap"><div className="spinner" /></div>}

        {/* Base meal */}
        <div className="card">
          <h3 className="mb-16">🍛 {t('baseMeal')}</h3>
          <div className="form-group">
            <label className="form-label">Name</label>
            <input className="form-input" placeholder="e.g. Kerala Sadya" value={baseMeal.name}
              onChange={e => setBaseMeal(b => ({ ...b, name: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <input className="form-input" placeholder="What's included..." value={baseMeal.description}
              onChange={e => setBaseMeal(b => ({ ...b, description: e.target.value }))} />
          </div>
          <div className="form-group">
            <label className="form-label">Price (₹)</label>
            <input className="form-input" type="number" placeholder="80" value={baseMeal.price}
              onChange={e => setBaseMeal(b => ({ ...b, price: e.target.value }))} />
          </div>
        </div>

        {/* Extras */}
        <div className="flex-between mb-8">
          <h3>{t('extras')}</h3>
          <button className="btn btn-secondary btn-sm" style={{ width: 'auto' }} onClick={addExtra}>+ Add Extra</button>
        </div>

        {extras.map((ex, i) => (
          <div key={i} className="card">
            <div className="flex-between mb-8">
              <h3>Extra #{i + 1}</h3>
              <button className="btn btn-danger btn-sm" style={{ width: 'auto' }} onClick={() => removeExtra(i)}>Remove</button>
            </div>
            <div className="form-group">
              <label className="form-label">Name</label>
              <input className="form-input" placeholder="e.g. Beef Curry" value={ex.name} onChange={e => updateExtra(i, 'name', e.target.value)} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div className="form-group">
                <label className="form-label">Price (₹)</label>
                <input className="form-input" type="number" value={ex.price} onChange={e => updateExtra(i, 'price', e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <select className="form-select" value={ex.category} onChange={e => updateExtra(i, 'category', e.target.value)}>
                  <option value="veg">🟢 Veg</option>
                  <option value="nonveg">🔴 Non-veg</option>
                  <option value="dessert">🍮 Dessert</option>
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <input className="form-input" placeholder="Optional" value={ex.description} onChange={e => updateExtra(i, 'description', e.target.value)} />
            </div>
          </div>
        ))}

        <div className="form-group">
          <label className="form-label">{t('notes')}</label>
          <textarea className="form-textarea" placeholder="Any special notes for today..." value={notes} onChange={e => setNotes(e.target.value)} />
        </div>

        {feedback && <p className={`mb-16 ${feedback.includes('!') ? 'text-success' : 'text-danger'}`}>{feedback}</p>}
        <button id="save-menu-btn" className="btn btn-primary" onClick={handleSave}
          disabled={!baseMeal.name || !baseMeal.price || saveMutation.isPending}>
          {saveMutation.isPending ? t('loading') : '💾 Save Menu'}
        </button>
      </div>
      <BottomNav />
    </div>
  );
}
