const express = require('express');
const { query } = require('../database/connection');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// All admin routes require authentication and Admin role
router.use(authenticate);
router.use(requireRole('Admin'));

// Dashboard stats
router.get('/dashboard', async (req, res) => {
  try {
    const [usersResult, transactionsResult, kycResult, g2BalanceResult] = await Promise.all([
      query('SELECT COUNT(*) as count FROM users WHERE role != $1', ['Admin']),
      query('SELECT COUNT(*) as count FROM transactions'),
      query('SELECT COUNT(*) as count FROM users WHERE kyc_verified = false AND role != $1', ['Admin']),
      query('SELECT COALESCE(SUM(balance), 0) as total FROM g2_central_account WHERE is_active = true'),
    ]);

    const totalUsers = parseInt(usersResult.rows[0].count);
    const totalTransactions = parseInt(transactionsResult.rows[0].count);
    const pendingKYC = parseInt(kycResult.rows[0].count);
    const g2AccountBalance = parseFloat(g2BalanceResult.rows[0].total || 0);

    // Get recent activity
    const recentActivity = await query(`
      SELECT 
        'transaction' as type,
        CONCAT('New ', type, ' transaction') as description,
        timestamp as time,
        '💰' as icon
      FROM transactions
      ORDER BY timestamp DESC
      LIMIT 5
    `);

    res.json({
      totalUsers,
      totalTransactions,
      pendingKYC,
      g2AccountBalance,
      recentActivity: recentActivity.rows.map(row => ({
        icon: row.icon,
        description: row.description,
        time: new Date(row.time).toLocaleString(),
      })),
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ error: 'Failed to load dashboard stats' });
  }
});

// Get all users
router.get('/users', async (req, res) => {
  try {
    const result = await query(
      `SELECT id, name, email, phone, role, balance, kyc_verified, created_at 
       FROM users 
       WHERE role != 'Admin'
       ORDER BY created_at DESC`
    );

    res.json({
      users: result.rows
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to get users' });
  }
});

// Get all transactions
router.get('/transactions', async (req, res) => {
  try {
    const { limit = 200, offset = 0, period = 'all' } = req.query;

    // Build date filter based on period
    let dateFilter = '';
    const now = new Date();
    let startDate = null;

    switch (period) {
      case 'today':
        startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        dateFilter = 'AND t.timestamp >= $3';
        break;
      case 'week':
        startDate = new Date(now);
        startDate.setDate(now.getDate() - 7);
        dateFilter = 'AND t.timestamp >= $3';
        break;
      case 'month':
        startDate = new Date(now);
        startDate.setMonth(now.getMonth() - 1);
        dateFilter = 'AND t.timestamp >= $3';
        break;
      default:
        dateFilter = '';
    }

    const queryParams = [parseInt(limit), parseInt(offset)];
    if (startDate) {
      queryParams.push(startDate.toISOString());
    }

    const result = await query(
      `SELECT t.*, 
              u1.name as sender_name,
              u1.phone as sender_phone,
              u2.name as receiver_name,
              u2.phone as receiver_phone
       FROM transactions t
       LEFT JOIN users u1 ON t.sender_id = u1.id
       LEFT JOIN users u2 ON t.receiver_id = u2.id
       WHERE 1=1 ${dateFilter}
       ORDER BY t.timestamp DESC
       LIMIT $1 OFFSET $2`,
      queryParams
    );

    // Get total count for the period
    const countParams = startDate ? [startDate.toISOString()] : [];
    const countResult = await query(
      `SELECT COUNT(*) as total 
       FROM transactions t
       WHERE 1=1 ${dateFilter}`,
      countParams
    );

    res.json({
      transactions: result.rows,
      count: result.rows.length,
      total: parseInt(countResult.rows[0]?.total || 0)
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({ error: 'Failed to get transactions' });
  }
});

module.exports = router;