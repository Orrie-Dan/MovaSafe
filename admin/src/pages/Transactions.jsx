import React, { useState, useEffect } from 'react';
import { adminAPI } from '../services/api';
import './Transactions.css';

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState('all');
  const [error, setError] = useState('');

  useEffect(() => {
    loadData();
  }, [dateRange]);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const txResponse = await adminAPI.getAllTransactions({ 
        limit: 200,
        period: dateRange 
      });
      setTransactions(txResponse.data.transactions || []);
    } catch (error) {
      console.error('Error loading transactions:', error);
      setError('Failed to load transactions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const sanitizeDescription = (text) => {
    if (!text) return '';
    // Replace legacy brand terms in stored descriptions
    return text
      .replaceAll('G2 Wallet', 'Fintech Wallet')
      .replaceAll('G2 Digital Wallet', 'Fintech Digital Wallet')
      .replaceAll('G2 Central Bank Account', 'Fintech Central Bank Account')
      .replaceAll('G2 Account', 'Fintech Account')
      .replaceAll('G2', 'Fintech');
  };

  if (loading) {
    return <div className="loading">Loading transactions...</div>;
  }

  return (
    <div className="transactions-page">
      <div className="page-header">
        <h2>Transactions & Reports</h2>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <select 
            value={dateRange} 
            onChange={(e) => setDateRange(e.target.value)}
            className="date-select"
          >
            <option value="all">All Time</option>
            <option value="today">Today</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
          </select>
          <button 
            onClick={loadData}
            style={{
              padding: '8px 16px',
              background: '#6200ee',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontSize: '14px'
            }}
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="error-message" style={{ 
          padding: '12px', 
          background: '#f8d7da', 
          color: '#721c24', 
          borderRadius: '6px', 
          marginBottom: '20px' 
        }}>
          {error}
        </div>
      )}

      <div className="transactions-stats" style={{ 
        display: 'flex', 
        gap: '20px', 
        marginBottom: '24px',
        padding: '16px',
        background: '#f8f9fa',
        borderRadius: '8px'
      }}>
        <div>
          <span style={{ fontSize: '14px', color: '#666' }}>Total Transactions: </span>
          <span style={{ fontSize: '18px', fontWeight: 'bold', color: '#333' }}>
            {transactions.length}
          </span>
        </div>
        <div>
          <span style={{ fontSize: '14px', color: '#666' }}>Total Amount: </span>
          <span style={{ fontSize: '18px', fontWeight: 'bold', color: '#6200ee' }}>
            {formatCurrency(transactions.reduce((sum, tx) => sum + parseFloat(tx.amount || 0), 0))}
          </span>
        </div>
      </div>

      <div className="transactions-table">
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Sender</th>
              <th>Receiver</th>
              <th>Amount</th>
              <th>Commission</th>
              <th>Status</th>
              <th>Description</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
                  No transactions found
                </td>
              </tr>
            ) : (
              transactions.map((tx) => (
                <tr key={tx.id}>
                  <td>
                    <span className={`type-badge type-${tx.type?.toLowerCase() || 'transfer'}`}>
                      {tx.type || 'Transfer'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: '500' }}>{tx.sender_name || 'System'}</span>
                      {tx.sender_phone && (
                        <span style={{ fontSize: '12px', color: '#666' }}>{tx.sender_phone}</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontWeight: '500' }}>{tx.receiver_name || 'System'}</span>
                      {tx.receiver_phone && (
                        <span style={{ fontSize: '12px', color: '#666' }}>{tx.receiver_phone}</span>
                      )}
                    </div>
                  </td>
                  <td style={{ fontWeight: '600', color: '#333' }}>
                    {formatCurrency(tx.amount || 0)}
                  </td>
                  <td>
                    {tx.commission && parseFloat(tx.commission) > 0 ? (
                      formatCurrency(tx.commission)
                    ) : (
                      <span style={{ color: '#999' }}>-</span>
                    )}
                  </td>
                  <td>
                    <span className={`status-badge status-${tx.status?.toLowerCase() || 'pending'}`}>
                      {tx.status || 'Pending'}
                    </span>
                  </td>
                  <td style={{ fontSize: '13px', color: '#666', maxWidth: '200px' }}>
                    {tx.description ? (
                      (() => {
                        const clean = sanitizeDescription(tx.description);
                        return (
                          <span title={clean}>
                            {clean.length > 50 
                              ? clean.substring(0, 50) + '...' 
                              : clean}
                          </span>
                        );
                      })()
                    ) : (
                      <span style={{ color: '#999' }}>-</span>
                    )}
                  </td>
                  <td style={{ fontSize: '13px', color: '#666' }}>
                    {tx.timestamp ? new Date(tx.timestamp).toLocaleString() : '-'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-RW', {
    style: 'currency',
    currency: 'RWF',
    minimumFractionDigits: 0,
  }).format(amount);
}
