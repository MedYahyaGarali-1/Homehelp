import React, { useState, useEffect } from 'react';
import { adminService } from '../services/api';
import toast from 'react-hot-toast';

export default function WorkersPage() {
  const [workers, setWorkers] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadWorkers(); }, [filter]);

  const loadWorkers = async () => {
    setLoading(true);
    try {
      const params = filter !== 'all' ? { status: filter } : {};
      const res = await adminService.getWorkers(params);
      setWorkers(res.data.workers);
    } catch (err) {
      toast.error('Failed to load workers');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      await adminService.approveWorker(id);
      toast.success('Worker approved ✅');
      loadWorkers();
    } catch (err) {
      toast.error(err.error || 'Failed');
    }
  };

  const handleSuspend = async (id) => {
    if (!window.confirm('Suspend this worker?')) return;
    try {
      await adminService.suspendWorker(id);
      toast.success('Worker suspended');
      loadWorkers();
    } catch (err) {
      toast.error(err.error || 'Failed');
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Worker Management</h1>
          <p className="page-subtitle">Approve, manage and monitor service providers</p>
        </div>
      </div>
      <div className="page-body">
        {/* Filters */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {['all', 'pending', 'approved', 'suspended'].map((f) => (
            <button
              key={f}
              className={`btn ${filter === f ? 'btn-primary' : 'btn-outline'} btn-sm`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        <div className="card">
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Worker</th>
                  <th>Email</th>
                  <th>Services</th>
                  <th>Rating</th>
                  <th>Jobs</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {workers.map((w) => (
                  <tr key={w._id}>
                    <td style={{ fontWeight: 600 }}>{w.user?.firstName} {w.user?.lastName}</td>
                    <td>{w.user?.email}</td>
                    <td>{w.services?.length || 0}</td>
                    <td>⭐ {w.rating?.toFixed(1) || '-'}</td>
                    <td>{w.completedJobs || 0}</td>
                    <td>
                      <span className={`badge ${w.isApproved ? 'badge-green' : w.isSuspended ? 'badge-red' : 'badge-yellow'}`}>
                        {w.isSuspended ? 'Suspended' : w.isApproved ? 'Approved' : 'Pending'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {!w.isApproved && !w.isSuspended && (
                          <button className="btn btn-success btn-sm" onClick={() => handleApprove(w._id)}>Approve</button>
                        )}
                        {!w.isSuspended && (
                          <button className="btn btn-danger btn-sm" onClick={() => handleSuspend(w._id)}>Suspend</button>
                        )}
                        {w.isSuspended && (
                          <button className="btn btn-success btn-sm" onClick={() => handleApprove(w._id)}>Reactivate</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {workers.length === 0 && !loading && (
                  <tr><td colSpan={7} style={{ textAlign: 'center', color: '#9CA3AF', padding: 40 }}>No workers found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
