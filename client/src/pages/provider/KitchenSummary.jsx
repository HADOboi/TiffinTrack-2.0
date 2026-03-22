import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getKitchenSummary, getProviderOrders, updateOrderStatus } from '../../api/endpoints';
import BottomNav from '../../components/BottomNav';

export default function KitchenSummary() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ['kitchen-summary', date],
    queryFn: () => getKitchenSummary(date).then(r => r.data),
  });

  const { data: orders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ['provider-orders', date],
    queryFn: () => getProviderOrders(date).then(r => r.data),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => updateOrderStatus(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['provider-orders', date] });
      qc.invalidateQueries({ queryKey: ['kitchen-summary', date] });
    },
  });

  return (
    <div className="page">
      <div className="page-header"><h2>🍳 {t('kitchenSummary')}</h2></div>
      <div className="page-content">
        <div className="form-group">
          <label className="form-label">{t('date')}</label>
          <input className="form-input" type="date" value={date} onChange={e => setDate(e.target.value)} />
        </div>

        {(summaryLoading || ordersLoading) && <div className="spinner-wrap"><div className="spinner" /></div>}

        {summary && (
          <>
            <div className="summary-grid">
              <div className="summary-stat"><h2>{summary.totalMeals}</h2><p>Total Meals</p></div>
              <div className="summary-stat"><h2>{summary.orderCount}</h2><p>Orders</p></div>
            </div>

            {summary.extras?.length > 0 && (
              <>
                <h3 className="mb-8">{t('extras')} to prepare</h3>
                {summary.extras.map(ex => (
                  <div key={ex.name} className="card flex-between">
                    <h3>{ex.name}</h3>
                    <span style={{ color: 'var(--color-primary)', fontWeight: 700, fontSize: '1.3rem' }}>×{ex.total}</span>
                  </div>
                ))}
              </>
            )}

            <h3 className="mb-8 mt-16">Pack List</h3>
            {orders.filter(o => o.status !== 'cancelled').map(order => {
              const isPacked = ['packed', 'delivered'].includes(order.status);
              return (
                <div key={order._id} className={`card ${isPacked ? 'card--highlight' : ''}`}>
                  <div className="flex-between">
                    <div>
                      <div className="flex-gap">
                        <span style={{ fontSize: '1.2rem' }}>{isPacked ? '✅' : '⬜'}</span>
                        <h3>{order.customerId?.userId?.name || 'Customer'}</h3>
                      </div>
                      <p className="mt-8">
                        🍛 ×{order.baseMealQuantity}
                        {order.extras?.map(e => ` + ${e.name}×${e.quantity}`).join('')}
                      </p>
                      {order.specialInstructions && <p className="text-muted mt-8">📌 {order.specialInstructions}</p>}
                    </div>
                    {!isPacked && (
                      <button id={`pack-${order._id}`} className="btn btn-primary btn-sm" style={{ width: 'auto' }}
                        onClick={() => statusMutation.mutate({ id: order._id, status: 'packed' })}
                        disabled={statusMutation.isPending}>
                        {t('markAsPacked')}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
