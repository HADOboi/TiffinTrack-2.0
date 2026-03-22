import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getCustomerMenu, placeOrder, getMyOrders, getMyProvidersForCustomer } from '../../api/endpoints';
import BottomNav from '../../components/BottomNav';

export default function CustomerMenu() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const tomorrow = (() => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); })();

  const [date, setDate] = useState(tomorrow);
  const [baseMealQty, setBaseMealQty] = useState(1);
  const [selectedExtras, setSelectedExtras] = useState({});
  const [instructions, setInstructions] = useState('');
  const [feedback, setFeedback] = useState('');

  const [providerId, setProviderId] = useState('');

  const { data: providers = [] } = useQuery({
    queryKey: ['customer-providers'],
    queryFn: () => getMyProvidersForCustomer().then(r => r.data),
  });

  React.useEffect(() => {
    if (providers.length > 0 && !providerId) setProviderId(providers[0]._id);
  }, [providers, providerId]);

  const { data: menu, isLoading, error } = useQuery({
    queryKey: ['customer-menu', providerId, date],
    queryFn: () => getCustomerMenu(date, providerId).then(r => r.data),
    enabled: !!providerId,
  });

  const { data: orders = [] } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => getMyOrders().then(r => r.data),
  });

  const existingOrder = orders.find(o => o.providerId?._id === providerId && o.date === date && o.status !== 'cancelled');

  const orderMutation = useMutation({
    mutationFn: placeOrder,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-orders'] });
      setFeedback('Order placed!');
    },
    onError: (err) => setFeedback(err.response?.data?.message || 'Failed to place order'),
  });

  const updateExtraQty = (extra, delta) => {
    setSelectedExtras(prev => {
      const next = { ...prev };
      const currentQty = next[extra._id]?.quantity || 0;
      const newQty = currentQty + delta;
      
      if (newQty <= 0) {
        delete next[extra._id];
      } else {
        next[extra._id] = { name: extra.name, quantity: newQty, price: extra.price, extraId: extra._id };
      }
      return next;
    });
  };

  const calcTotal = () => {
    if (!menu) return 0;
    return baseMealQty * menu.baseMeal.price + Object.values(selectedExtras).reduce((s, e) => s + e.quantity * e.price, 0);
  };

  const handleOrder = () => {
    orderMutation.mutate({
      providerId,
      date,
      baseMealQuantity: baseMealQty,
      extras: Object.values(selectedExtras),
      specialInstructions: instructions,
    });
  };

  return (
    <div className="page">
      <div className="page-header"><h2>🍽️ {t('menu')}</h2></div>
      <div className="page-content">

        {/* Provider picker */}
        {providers.length > 1 && (
          <div className="form-group">
            <label className="form-label">{t('provider', 'Provider')}</label>
            <select className="form-select" value={providerId} onChange={e => { setProviderId(e.target.value); setFeedback(''); setSelectedExtras({}); setBaseMealQty(1); }}>
              {providers.map(p => <option key={p._id} value={p._id}>{p.businessName}</option>)}
            </select>
          </div>
        )}

        {/* Date picker */}
        <div className="form-group">
          <label className="form-label">{t('date')}</label>
          <input className="form-input" type="date" value={date} min={new Date().toISOString().slice(0,10)}
            onChange={(e) => { setDate(e.target.value); setFeedback(''); setSelectedExtras({}); setBaseMealQty(1); }} />
        </div>

        {isLoading && <div className="spinner-wrap"><div className="spinner" /></div>}
        {error && <div className="card"><p className="text-muted">{t('noMenu')}</p></div>}

        {menu && (
          <>
            {existingOrder && (
              <div className="card card--highlight mb-16">
                <p>✅ You already have an order for this date — <strong>₹{existingOrder.totalAmount}</strong></p>
                <p className="text-muted mt-8">Submitting again will <strong>update</strong> your order.</p>
              </div>
            )}

            {/* Base meal */}
            <div className="card">
              <div className="flex-between mb-8">
                <div>
                  <h3>🍛 {menu.baseMeal.name}</h3>
                  <p className="mt-8">{menu.baseMeal.description}</p>
                </div>
                <span style={{ color: 'var(--color-primary)', fontWeight: 700, fontSize: '1.1rem' }}>₹{menu.baseMeal.price}</span>
              </div>
              <div className="flex-gap" style={{ justifyContent: 'flex-end' }}>
                <label className="form-label" style={{ marginBottom: 0 }}>{t('quantity')}</label>
                <button className="btn btn-secondary btn-sm" style={{ width: 36, padding: '6px' }} onClick={() => setBaseMealQty(q => Math.max(0, q - 1))}>−</button>
                <span style={{ fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{baseMealQty}</span>
                <button className="btn btn-secondary btn-sm" style={{ width: 36, padding: '6px' }} onClick={() => setBaseMealQty(q => q + 1)}>+</button>
              </div>
            </div>

            {/* Extras */}
            {menu.extras?.filter(e => e.available).length > 0 && (
              <>
                <h3 className="mb-8">{t('extras')}</h3>
                {menu.extras.filter(e => e.available).map(extra => {
                  const qty = selectedExtras[extra._id]?.quantity || 0;
                  return (
                  <div key={extra._id} className={`card ${qty > 0 ? 'card--highlight' : ''}`}>
                    <div className="flex-between">
                      <div>
                        <div className="flex-gap">
                          <h3>{extra.name}</h3>
                          <span className={`badge badge-${extra.category === 'nonveg' ? 'cancelled' : 'confirmed'}`}>{extra.category}</span>
                        </div>
                        {extra.description && <p className="mt-8">{extra.description}</p>}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ color: 'var(--color-primary)', fontWeight: 700 }}>₹{extra.price}</span>
                        <div className="flex-gap mt-8" style={{ justifySelf: 'flex-end', justifyContent: 'flex-end', width: 'auto' }}>
                          <button className="btn btn-secondary btn-sm" style={{ width: 32, padding: '4px' }} onClick={() => updateExtraQty(extra, -1)}>−</button>
                          <span style={{ fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{qty}</span>
                          <button className="btn btn-secondary btn-sm" style={{ width: 32, padding: '4px' }} onClick={() => updateExtraQty(extra, 1)}>+</button>
                        </div>
                      </div>
                    </div>
                  </div>
                )})}
              </>
            )}

            {/* Notes */}
            {menu.notes && <div className="card"><p>📌 {menu.notes}</p></div>}

            {/* Instructions */}
            <div className="form-group">
              <label className="form-label">{t('instructions')}</label>
              <textarea className="form-textarea" placeholder="Any special requests..." value={instructions}
                onChange={e => setInstructions(e.target.value)} />
            </div>

            {/* Summary & Order */}
            <div className="card card--highlight">
              <div className="flex-between">
                <h3>{t('total')}</h3>
                <h3 style={{ color: 'var(--color-primary)' }}>₹{calcTotal()}</h3>
              </div>
            </div>

            {feedback && <p className={`mb-16 ${feedback.includes('!') ? 'text-success' : 'text-danger'}`}>{feedback}</p>}

            <button id="place-order-btn" className="btn btn-primary" onClick={handleOrder} disabled={orderMutation.isPending}>
              {orderMutation.isPending ? t('loading') : (existingOrder ? '✏️ Update Order' : `✅ ${t('placeOrder')}`)}</button>
          </>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
