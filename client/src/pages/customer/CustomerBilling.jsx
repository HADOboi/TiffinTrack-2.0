import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getMyBill, recordPayment, getMyProvidersForCustomer } from '../../api/endpoints';
import BottomNav from '../../components/BottomNav';

export default function CustomerBilling() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const now = new Date();
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);

  const { data: providers = [] } = useQuery({ queryKey: ['customer-providers'], queryFn: () => getMyProvidersForCustomer().then(r => r.data) });
  const [providerId, setProviderId] = useState('');
  React.useEffect(() => { if (providers.length > 0 && !providerId) setProviderId(providers[0]._id); }, [providers, providerId]);

  const { data, isLoading } = useQuery({
    queryKey: ['customer-bill', month, providerId],
    queryFn: () => getMyBill(month, providerId).then(r => r.data),
    enabled: !!providerId,
  });

  const [showPayForm, setShowPayForm] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('cash');
  const [payRef, setPayRef] = useState('');

  const payMutation = useMutation({
    mutationFn: (d) => recordPayment(d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['customer-bill', month, providerId] });
      setShowPayForm(false);
      setPayAmount('');
    },
  });

  const handlePay = () => {
    payMutation.mutate({ amount: parseFloat(payAmount), forMonth: month, providerId, mode: payMode, reference: payRef });
  };

  return (
    <div className="page">
      <div className="page-header"><h2>💰 {t('billing')}</h2></div>
      <div className="page-content">

        {providers.length > 1 && (
          <div className="form-group">
            <label className="form-label">{t('provider', 'Provider')}</label>
            <select className="form-select" value={providerId} onChange={e => setProviderId(e.target.value)}>
              {providers.map(p => <option key={p._id} value={p._id}>{p.businessName}</option>)}
            </select>
          </div>
        )}

        <div className="form-group">
          <label className="form-label">{t('month')}</label>
          <input className="form-input" type="month" value={month} onChange={e => setMonth(e.target.value)} />
        </div>

        {isLoading && <div className="spinner-wrap"><div className="spinner" /></div>}

        {data && (
          <>
            <div className="summary-grid">
              <div className="summary-stat"><h2>₹{data.totalBilled}</h2><p>{t('total')}</p></div>
              <div className="summary-stat"><h2>₹{data.totalPaid}</h2><p>{t('paid')}</p></div>
            </div>
            <div className="card card--highlight">
              <div className="flex-between">
                <h3>{t('balance')}</h3>
                <h2 style={{ color: data.balance > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>₹{data.balance}</h2>
              </div>
            </div>

            {/* Orders list */}
            <h3 className="mb-8 mt-16">Orders this month</h3>
            {data.orders.map(o => (
              <div key={o._id} className="card">
                <div className="flex-between">
                  <span>{o.date}</span>
                  <span style={{ color: 'var(--color-primary)', fontWeight: 600 }}>₹{o.totalAmount}</span>
                </div>
              </div>
            ))}

            {/* Payment history */}
            {data.payments.length > 0 && (
              <>
                <h3 className="mb-8 mt-16">Payments</h3>
                {data.payments.map(p => (
                  <div key={p._id} className="card">
                    <div className="flex-between">
                      <div>
                        <span className="badge badge-confirmed">{p.mode}</span>
                        {p.reference && <span className="text-muted" style={{ marginLeft: 8 }}>{p.reference}</span>}
                      </div>
                      <span className="text-success" style={{ fontWeight: 600 }}>₹{p.amount}</span>
                    </div>
                  </div>
                ))}
              </>
            )}

            {/* Record payment */}
            {!showPayForm ? (
              <button id="record-payment-btn" className="btn btn-secondary mt-16" onClick={() => setShowPayForm(true)}>
                💳 {t('recordPayment')}
              </button>
            ) : (
              <div className="card mt-16">
                <h3 className="mb-16">Record Payment</h3>
                <div className="form-group">
                  <label className="form-label">Amount</label>
                  <input className="form-input" type="number" placeholder="0" value={payAmount} onChange={e => setPayAmount(e.target.value)} />
                </div>
                <div className="form-group">
                  <label className="form-label">{t('paymentMode')}</label>
                  <select className="form-select" value={payMode} onChange={e => setPayMode(e.target.value)}>
                    <option value="cash">{t('cash')}</option>
                    <option value="upi">{t('upi')}</option>
                    <option value="bank">{t('bank')}</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">{t('reference')}</label>
                  <input className="form-input" placeholder="UPI ref / transaction ID" value={payRef} onChange={e => setPayRef(e.target.value)} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <button className="btn btn-secondary" onClick={() => setShowPayForm(false)}>{t('cancel')}</button>
                  <button className="btn btn-primary" onClick={handlePay} disabled={!payAmount || payMutation.isPending}>{t('save')}</button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
