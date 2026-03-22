import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getProviderOrders, updateOrderStatus } from '../../api/endpoints';
import BottomNav from '../../components/BottomNav';

export default function ProviderOrders() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['provider-orders', date],
    queryFn: () => getProviderOrders(date).then(r => r.data),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => updateOrderStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['provider-orders', date] }),
  });

  const statusFlow = ['confirmed', 'preparing', 'packed', 'delivered'];
  const nextStatus = (current) => {
    const idx = statusFlow.indexOf(current);
    return idx < statusFlow.length - 1 ? statusFlow[idx + 1] : null;
  };

  return (
    <div className="page">
      <div className="page-header"><h2>📦 {t('orders')}</h2></div>
      <div className="page-content">
        <div className="form-group">
          <label className="form-label">{t('date')}</label>
          <input className="form-input" type="date" value={date} onChange={e => setDate(e.target.value)} />
        </div>

        {isLoading && <div className="spinner-wrap"><div className="spinner" /></div>}
        {!isLoading && orders.length === 0 && <div className="card"><p>{t('noOrders')}</p></div>}

        {orders.filter(o => o.status !== 'cancelled').map(order => {
          const customer = order.customerId;
          const name = customer?.userId?.name || 'Customer';
          const phone = customer?.userId?.phone || '';
          const next = nextStatus(order.status);
          return (
            <div key={order._id} className="card" style={{ borderLeft: `3px solid var(--color-primary)` }}>
              <div className="flex-between mb-8">
                <h3>{name}</h3>
                <span className={`badge badge-${order.status}`}>{t(order.status)}</span>
              </div>
              <p>🍛 Base × {order.baseMealQuantity}</p>
              {order.extras?.map((e, i) => <p key={i}>• {e.name} × {e.quantity}</p>)}
              {order.specialInstructions && <p className="mt-8 text-muted">📌 {order.specialInstructions}</p>}
              <div className="divider" />
              <div className="flex-between">
                <a href={`https://wa.me/${phone.replace(/\D/g,'')}`} target="_blank" rel="noopener noreferrer"
                  className="btn btn-whatsapp btn-sm" style={{ width: 'auto' }}>WhatsApp</a>
                {next && (
                  <button id={`status-${order._id}`} className="btn btn-primary btn-sm" style={{ width: 'auto' }}
                    onClick={() => statusMutation.mutate({ id: order._id, status: next })}
                    disabled={statusMutation.isPending}>
                    → {t(next)}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <BottomNav />
    </div>
  );
}
