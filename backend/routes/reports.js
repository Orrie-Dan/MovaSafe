const express = require('express');
const { query } = require('../database/connection');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// All routes require Admin authentication
router.use(authenticate);
router.use(requireRole('Admin'));

// Export transactions to CSV
router.get('/transactions/csv', async (req, res) => {
  try {
    const { startDate, endDate, type, status } = req.query;

    let whereClause = 'WHERE 1=1';
    const params = [];
    let paramCount = 1;

    if (startDate) {
      whereClause += ` AND DATE(t.timestamp) >= $${paramCount}`;
      params.push(startDate);
      paramCount++;
    }

    if (endDate) {
      whereClause += ` AND DATE(t.timestamp) <= $${paramCount}`;
      params.push(endDate);
      paramCount++;
    }

    if (type) {
      whereClause += ` AND t.type = $${paramCount}`;
      params.push(type);
      paramCount++;
    }

    if (status) {
      whereClause += ` AND t.status = $${paramCount}`;
      params.push(status);
      paramCount++;
    }

    const result = await query(
      `SELECT 
        t.id,
        t.type,
        t.amount,
        t.commission,
        t.status,
        t.description,
        t.timestamp,
        u1.name as sender_name,
        u1.email as sender_email,
        u2.name as receiver_name,
        u2.email as receiver_email
       FROM transactions t
       LEFT JOIN users u1 ON t.sender_id = u1.id
       LEFT JOIN users u2 ON t.receiver_id = u2.id
       ${whereClause}
       ORDER BY t.timestamp DESC`
    );

    // Generate CSV
    const headers = ['ID', 'Type', 'Amount', 'Commission', 'Status', 'Description', 'Timestamp', 'Sender', 'Sender Email', 'Receiver', 'Receiver Email'];
    const csvRows = [headers.join(',')];

    result.rows.forEach(row => {
      const values = [
        row.id,
        row.type,
        row.amount,
        row.commission || 0,
        row.status,
        `"${(row.description || '').replace(/"/g, '""')}"`,
        row.timestamp,
        row.sender_name || '',
        row.sender_email || '',
        row.receiver_name || '',
        row.receiver_email || ''
      ];
      csvRows.push(values.join(','));
    });

    const csv = csvRows.join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=transactions-${Date.now()}.csv`);
    res.send(csv);
  } catch (error) {
    console.error('CSV export error:', error);
    res.status(500).json({ error: 'Failed to export transactions' });
  }
});

// Export users to CSV
router.get('/users/csv', async (req, res) => {
  try {
    const result = await query(
      `SELECT id, name, email, phone, role, balance, kyc_verified, created_at
       FROM users
       WHERE role != 'Admin'
       ORDER BY created_at DESC`
    );

    const headers = ['ID', 'Name', 'Email', 'Phone', 'Role', 'Balance', 'KYC Verified', 'Created At'];
    const csvRows = [headers.join(',')];

    result.rows.forEach(row => {
      const values = [
        row.id,
        `"${row.name.replace(/"/g, '""')}"`,
        row.email,
        row.phone,
        row.role,
        row.balance || 0,
        row.kyc_verified ? 'Yes' : 'No',
        row.created_at
      ];
      csvRows.push(values.join(','));
    });

    const csv = csvRows.join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=users-${Date.now()}.csv`);
    res.send(csv);
  } catch (error) {
    console.error('CSV export error:', error);
    res.status(500).json({ error: 'Failed to export users' });
  }
});

module.exports = router;
