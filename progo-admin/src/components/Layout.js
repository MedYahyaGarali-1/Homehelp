import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiHome, FiUsers, FiTool, FiCalendar, FiDollarSign, FiGrid, FiLogOut } from 'react-icons/fi';

export default function Layout() {
  const { admin, logout } = useAuth();

  const links = [
    { to: '/', icon: <FiHome />, label: 'Dashboard', end: true },
    { to: '/workers', icon: <FiTool />, label: 'Workers' },
    { to: '/bookings', icon: <FiCalendar />, label: 'Bookings' },
    { to: '/transactions', icon: <FiDollarSign />, label: 'Transactions' },
    { to: '/categories', icon: <FiGrid />, label: 'Categories' },
    { to: '/users', icon: <FiUsers />, label: 'Users' },
  ];

  return (
    <div className="app-container">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <span>P</span> ProGo Admin
        </div>
        <nav className="sidebar-nav">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.end}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              {link.icon}
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <div style={{ marginBottom: 8 }}>
            Signed in as <strong>{admin?.firstName}</strong>
          </div>
          <button className="sidebar-link" onClick={logout} style={{ padding: '8px 0' }}>
            <FiLogOut /> Logout
          </button>
        </div>
      </aside>

      {/* Main */}
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
