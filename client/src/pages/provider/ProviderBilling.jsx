import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getProviderBilling, getMyCustomers, recordPayment } from '../../api/endpoints';
import BottomNav from '../../components/BottomNav';

function buildBillMessage(customerName, month, totalBilled, totalPaid, balance) {
  return `🍱 *TiffinTrack Bill - ${month}*\nHi ${customerName}!\n\n` +
    `Total billed: ₹${totalBilled}\nPaid: ₹${totalPaid}\nBalance: ₹${balance}\n\n` +
    `Please transfer via UPI or cash. Thank you! 🙏`;
}

function buildReminderMessage(customerName) {
  return `🍱 *TiffinTrack Reminder*\nHi ${customerName}! Please place your order for tomorrow before the cutoff time. Thank you! 🙏`;
}

export default function ProviderBilling() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const now = new Date();
  const [month, setMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  const [payTarget, setPayTarget] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState('cash');
  const [payRef, setPayRef] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['provider-billing', month],
    queryFn: () => getProviderBilling(month).then(r => r.data),
  });

  const { data: customers = [] } = useQuery({
    queryKey: ['my-customers'],
    queryFn: () => getMyCustomers().then(r => r.data),
  });

  const payMutation = useMutation({
    mutationFn: (d) => recordPayment(d),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['provider-billing', month] });
      setPayTarget(null);
      setPayAmount('');
    },
  });

  const getPhone = (customerId) => {
    const c = customers.find(c => c._id === customerId);
    return c?.userId?.phone || '';
  };

  return (
    <div className="page">
      <div className="page-header"><h2>💰 {t('billing')}</h2></div>
      <div className="page-content">
        <div className="form-group">
          <label className="form-label">{t('month')}</label>
          <input className="form-input" type="month" value={month} onChange={e => setMonth(e.target.value)} />
        </div>

        {isLoading && <div className="spinner-wrap"><div className="spinner" /></div>}

        {data?.billing?.map(row => {
          const phone = getPhone(row.customer.id);
          const billMsg = buildBillMessage(row.customer.name, month, row.totalBilled, row.totalPaid, row.balance);
          const reminderMsg = buildReminderMessage(row.customer.name);
          const billUrl = `https://wa.me/${phone.replace(/\D/g,'')}?text=${encodeURIComponent(billMsg)}`;
          const reminderUrl = `https://wa.me/${phone.replace(/\D/g,'')}?text=${encodeURIComponent(reminderMsg)}`;
          return (
            <div key={row.customer.id} className="card">
              <div className="flex-between mb-8">
                <div>
                  <h3>{row.customer.name}</h3>
                  <p>{row.customer.phone}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ color: 'var(--color-primary)', fontWeight: 700, fontSize: '1.1rem' }}>₹{row.totalBilled}</div>
                  <p>{row.orderCount} orders</p>
                </div>
              </div>
              <div className="flex-between mb-8">
                <span>Paid: <strong className="text-success">₹{row.totalPaid}</strong></span>
                <span>Balance: <strong style={{ color: row.balance > 0 ? 'var(--color-danger)' : 'var(--color-success)' }}>₹{row.balance}</strong></span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
                <a id={`bill-wa-${row.customer.id}`} href={billUrl} target="_blank" rel="noopener noreferrer"
                  className="btn btn-whatsapp btn-sm">💬 {t('sendBill')}</a>
                <a href={reminderUrl} target="_blank" rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm">🔔 Remind</a>
                <button className="btn btn-secondary btn-sm"
                  onClick={() => { setPayTarget(row.customer); setPayAmount(String(row.balance)); }}>
                  + Payment
                </button>
              </div>

              {/* Inline payment form */}
              {payTarget?.id === row.customer.id && (
                <div style={{ marginTop: 12, borderTop: '1px solid var(--color-border)', paddingTop: 12 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div className="form-group">
                      <label className="form-label">Amount</label>
                      <input className="form-input" type="number" value={payAmount} onChange={e => setPayAmount(e.target.value)} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Mode</label>
                      <select className="form-select" value={payMode} onChange={e => setPayMode(e.target.value)}>
                        <option value="cash">Cash</option>
                        <option value="upi">UPI</option>
                        <option value="bank">Bank</option>
                      </select>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ref #</label>
                    <input className="form-input" placeholder="optional" value={payRef} onChange={e => setPayRef(e.target.value)} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <button className="btn btn-secondary" onClick={() => setPayTarget(null)}>Cancel</button>
                    <button className="btn btn-primary" disabled={!payAmount || payMutation.isPending}
                      onClick={() => payMutation.mutate({ customerId: payTarget.id, amount: parseFloat(payAmount), forMonth: month, mode: payMode, reference: payRef })}>
                      Save
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <BottomNav />
    </div>
  );
}
