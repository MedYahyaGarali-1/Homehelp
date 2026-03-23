import React, { useState, useEffect } from 'react';
import { adminService } from '../services/api';
import toast from 'react-hot-toast';

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [disputeModal, setDisputeModal] = useState(null);
  const [resolution, setResolution] = useState('');

  useEffect(() => { loadBookings(); }, [filter]);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const params = filter !== 'all' ? { status: filter } : {};
      const res = await adminService.getBookings(params);
      setBookings(res.data.bookings);
    } catch (err) {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  const handleResolveDispute = async () => {
    if (!resolution.trim()) return toast.error('Please enter a resolution');
    try {
      await adminService.resolveDispute(disputeModal._id, {
        resolution,
        action: 'refund_customer',
      });
      toast.success('Dispute resolved');
      setDisputeModal(null);
      setResolution('');
      loadBookings();
    } catch (err) {
      toast.error(err.error || 'Failed');
    }
  };

  const statusColors = {
    pending: 'badge-yellow', accepted: 'badge-blue', in_progress: 'badge-blue',
    completed: 'badge-green', cancelled: 'badge-gray', disputed: 'badge-red',
    paid_out: 'badge-green',
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Booking Management</h1>
          <p className="page-subtitle">Monitor all bookings and resolve disputes</p>
        </div>
      </div>
      <div className="page-body">
        <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
          {['all', 'pending', 'accepted', 'in_progress', 'completed', 'disputed', 'cancelled'].map((f) => (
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
                  <th>ID</th>
                  <th>Customer</th>
                  <th>Worker</th>
                  <th>Service</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{b._id.slice(-8)}</td>
                    <td>{b.customer?.firstName} {b.customer?.lastName}</td>
                    <td>{b.worker?.firstName} {b.worker?.lastName}</td>
                    <td>{b.service?.name}</td>
                    <td>{new Date(b.scheduledDate).toLocaleDateString()}</td>
                    <td style={{ fontWeight: 600 }}>{b.totalAmount} TND</td>
                    <td><span className={`badge ${statusColors[b.status] || 'badge-gray'}`}>{b.status?.replace('_', ' ')}</span></td>
                    <td>
                      {b.status === 'disputed' && (
                        <button className="btn btn-primary btn-sm" onClick={() => setDisputeModal(b)}>Resolve</button>
                      )}
                    </td>
                  </tr>
                ))}
                {bookings.length === 0 && !loading && (
                  <tr><td colSpan={8} style={{ textAlign: 'center', color: '#9CA3AF', padding: 40 }}>No bookings found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Dispute Resolution Modal */}
      {disputeModal && (
        <div className="modal-overlay" onClick={() => setDisputeModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">⚠️ Resolve Dispute</h2>
            <div style={{ marginBottom: 16 }}>
              <p><strong>Booking:</strong> {disputeModal._id.slice(-8)}</p>
              <p><strong>Customer:</strong> {disputeModal.customer?.firstName} {disputeModal.customer?.lastName}</p>
              <p><strong>Worker:</strong> {disputeModal.worker?.firstName} {disputeModal.worker?.lastName}</p>
              <p><strong>Amount:</strong> {disputeModal.totalAmount} TND</p>
              {disputeModal.dispute?.reason && (
                <p style={{ marginTop: 8 }}><strong>Dispute Reason:</strong> {disputeModal.dispute.reason}</p>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Resolution</label>
              <textarea className="form-input" rows={3} value={resolution} onChange={(e) => setResolution(e.target.value)} placeholder="Describe the resolution..." />
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button className="btn btn-outline" onClick={() => setDisputeModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleResolveDispute}>Resolve Dispute</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
