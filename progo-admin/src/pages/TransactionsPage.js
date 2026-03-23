import React, { useState, useEffect } from 'react';
import { adminService } from '../services/api';
import toast from 'react-hot-toast';

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadTransactions(); }, [filter]);

  const loadTransactions = async () => {
    setLoading(true);
    try {
      const params = filter !== 'all' ? { type: filter } : {};
      const res = await adminService.getTransactions(params);
      setTransactions(res.data.transactions);
    } catch (err) {
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  const typeColors = {
    payment: 'badge-blue', escrow_hold: 'badge-yellow', escrow_release: 'badge-green',
    commission: 'badge-green', refund: 'badge-red', withdrawal: 'badge-gray', payout: 'badge-green',
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Transactions</h1>
          <p className="page-subtitle">Monitor all financial transactions</p>
        </div>
      </div>
      <div className="page-body">
        <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
          {['all', 'payment', 'escrow_hold', 'escrow_release', 'commission', 'payout', 'refund', 'withdrawal'].map((f) => (
            <button key={f} className={`btn ${filter === f ? 'btn-primary' : 'btn-outline'} btn-sm`} onClick={() => setFilter(f)}>
              {f.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
            </button>
          ))}
        </div>

        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>From</th>
                  <th>To</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Booking</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((tx) => (
                  <tr key={tx._id}>
                    <td>{new Date(tx.createdAt).toLocaleDateString()}</td>
                    <td><span className={`badge ${typeColors[tx.type] || 'badge-gray'}`}>{tx.type?.replace('_', ' ')}</span></td>
                    <td>{tx.from?.firstName || 'Platform'} {tx.from?.lastName || ''}</td>
                    <td>{tx.to?.firstName || 'Platform'} {tx.to?.lastName || ''}</td>
                    <td style={{ fontWeight: 700 }}>{tx.amount?.toFixed(2)} TND</td>
                    <td><span className={`badge ${tx.status === 'completed' ? 'badge-green' : 'badge-yellow'}`}>{tx.status}</span></td>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{tx.booking?._id?.slice(-8) || '-'}</td>
                  </tr>
                ))}
                {transactions.length === 0 && !loading && (
                  <tr><td colSpan={7} style={{ textAlign: 'center', color: '#9CA3AF', padding: 40 }}>No transactions found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
