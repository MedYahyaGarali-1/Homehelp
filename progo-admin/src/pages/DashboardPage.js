import React, { useState, useEffect } from 'react';
import { adminService } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService.getDashboard()
      .then((res) => setData(res.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-body">Loading dashboard...</div>;

  const stats = [
    { label: 'Total Users', value: data?.stats?.totalUsers || 0, icon: '👥', bg: '#EEF2FF' },
    { label: 'Total Workers', value: data?.stats?.totalWorkers || 0, icon: '🔧', bg: '#D1FAE5' },
    { label: 'Total Bookings', value: data?.stats?.totalBookings || 0, icon: '📋', bg: '#FEF3C7' },
    { label: 'Revenue (TND)', value: data?.stats?.totalRevenue?.toFixed(2) || '0.00', icon: '💰', bg: '#DBEAFE' },
    { label: 'Pending Workers', value: data?.stats?.pendingWorkers || 0, icon: '⏳', bg: '#FEE2E2' },
    { label: 'Active Disputes', value: data?.stats?.activeDisputes || 0, icon: '⚠️', bg: '#FEF3C7' },
  ];

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Platform overview and analytics</p>
        </div>
      </div>

      <div className="page-body">
        {/* Stats */}
        <div className="stats-grid">
          {stats.map((stat) => (
            <div className="stat-card" key={stat.label}>
              <div className="stat-icon" style={{ background: stat.bg }}>{stat.icon}</div>
              <div className="stat-value">{stat.value}</div>
              <div className="stat-label">{stat.label}</div>
            </div>
          ))}
        </div>

        <div className="grid-2">
          {/* Bookings by Category */}
          <div className="card">
            <h3 className="card-title">Bookings by Category</h3>
            <div style={{ height: 300 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.bookingsByCategory || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3F4F6" />
                  <XAxis dataKey="_id" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Top Workers */}
          <div className="card">
            <h3 className="card-title">Top Rated Workers</h3>
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Worker</th>
                    <th>Rating</th>
                    <th>Jobs</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.topWorkers || []).map((w) => (
                    <tr key={w._id}>
                      <td style={{ fontWeight: 600 }}>{w.user?.firstName} {w.user?.lastName}</td>
                      <td>⭐ {w.rating?.toFixed(1)}</td>
                      <td>{w.completedJobs}</td>
                    </tr>
                  ))}
                  {data?.topWorkers?.length === 0 && (
                    <tr><td colSpan={3} style={{ textAlign: 'center', color: '#9CA3AF' }}>No workers yet</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
