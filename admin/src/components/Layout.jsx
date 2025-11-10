import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Layout.css';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();

  const isActive = (path) => location.pathname === path;

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>Fintech Wallet</h2>
          <p>Admin Dashboard</p>
        </div>

        <nav className="sidebar-nav">
          <Link to="/" className={isActive('/') ? 'active' : ''}>
            <span className="icon">📊</span>
            Dashboard
          </Link>
          <Link to="/users" className={isActive('/users') ? 'active' : ''}>
            <span className="icon">👥</span>
            Users
          </Link>
          <Link to="/transactions" className={isActive('/transactions') ? 'active' : ''}>
            <span className="icon">💰</span>
            Transactions
          </Link>
          <Link to="/kyc" className={isActive('/kyc') ? 'active' : ''}>
            <span className="icon">✅</span>
            KYC Verification
          </Link>
          <Link to="/g2account" className={isActive('/g2account') ? 'active' : ''}>
            <span className="icon">🏦</span>
            Fintech Central Account
          </Link>
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <p className="user-name">{user?.name}</p>
            <p className="user-role">{user?.role}</p>
          </div>
          <button onClick={logout} className="logout-button">
            Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="top-header">
          <h1>{getPageTitle(location.pathname)}</h1>
        </header>
        <div className="content-area">
          {children}
        </div>
      </main>
    </div>
  );
}

function getPageTitle(path) {
  const titles = {
    '/': 'Dashboard',
    '/users': 'User Management',
    '/transactions': 'Transactions & Reports',
    '/kyc': 'KYC Verification',
    '/g2account': 'Fintech Central Bank Account',
  };
  return titles[path] || 'Admin Dashboard';
}
