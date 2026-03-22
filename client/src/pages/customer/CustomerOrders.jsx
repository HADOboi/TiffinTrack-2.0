import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getMyOrders, cancelOrder } from '../../api/endpoints';
import BottomNav from '../../components/BottomNav';

export default function CustomerOrders() {
  const { t } = useTranslation();
  const qc = useQueryClient();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => getMyOrders().then(r => r.data),
  });

  const cancelMutation = useMutation({
    mutationFn: cancelOrder,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-orders'] }),
  });

  const sorted = [...orders].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="page">
      <div className="page-header"><h2>📦 {t('orders')}</h2></div>
      <div className="page-content">
        {isLoading && <div className="spinner-wrap"><div className="spinner" /></div>}
        {!isLoading && sorted.length === 0 && <div className="card"><p>{t('noOrders')}</p></div>}

        {sorted.map(order => (
          <div key={order._id} className="card" style={{ borderLeft: `3px solid ${order.status === 'cancelled' ? 'var(--color-danger)' : 'var(--color-primary)'}` }}>
            <div className="flex-between mb-8">
              <div>
                <h3 style={{ fontSize: '1.1rem' }}>{order.date}</h3>
                <span className="text-muted" style={{ fontSize: '0.8rem' }}>👩‍🍳 {order.providerId?.businessName}</span>
              </div>
              <span className={`badge badge-${order.status}`}>{t(order.status)}</span>
            </div>
            <p>🍛 Base meal × {order.baseMealQuantity}</p>
            {order.extras?.length > 0 && (
              <div className="mt-8">
                {order.extras.map((e, i) => (
                  <p key={i}>• {e.name} × {e.quantity} — ₹{e.price * e.quantity}</p>
                ))}
              </div>
            )}
            {order.specialInstructions && <p className="mt-8 text-muted">📌 {order.specialInstructions}</p>}
            <div className="divider" />
            <div className="flex-between">
              <strong style={{ color: 'var(--color-primary)' }}>₹{order.totalAmount}</strong>
              {order.status !== 'cancelled' && order.status !== 'delivered' && (
                <button className="btn btn-danger btn-sm" style={{ width: 'auto' }}
                  onClick={() => cancelMutation.mutate(order._id)}
                  disabled={cancelMutation.isPending}>
                  {t('cancelOrder')}
                </button>
              )}
            </div>
            {cancelMutation.isError && <p className="text-danger mt-8" style={{ fontSize: '0.8rem' }}>
              {cancelMutation.error?.response?.data?.message}
            </p>}
          </div>
        ))}
      </div>
      <BottomNav />
    </div>
  );
}
