const express = require('express');
const { query } = require('../database/connection');
const { authenticate, requireRole } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// All routes require Admin authentication
router.use(authenticate);
router.use(requireRole('Admin'));

// Get G2 Central Bank Account balance
router.get('/balance', async (req, res) => {
  try {
    const result = await query(
      'SELECT id, account_number, account_name, balance, currency, bank_name, is_active FROM g2_central_account WHERE is_active = true ORDER BY created_at DESC LIMIT 1'
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'G2 Central Bank account not found' });
    }

    res.json({
      account: result.rows[0],
      balance: parseFloat(result.rows[0].balance) || 0
    });
  } catch (error) {
    console.error('Get G2 balance error:', error);
    res.status(500).json({ error: 'Failed to get G2 account balance' });
  }
});

// Fund G2 Central Bank Account (Initial funding or top-up from Central Bank)
router.post('/fund', [
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('description').optional().isString(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { amount, description } = req.body;
    const fundAmount = parseFloat(amount);

    // Get or create G2 account
    let g2AccountResult = await query(
      'SELECT id, balance FROM g2_central_account WHERE is_active = true ORDER BY created_at DESC LIMIT 1'
    );

    let g2Account;
    let g2Balance;

    if (g2AccountResult.rows.length === 0) {
      // Create G2 Central Bank Account
      const createResult = await query(
        `INSERT INTO g2_central_account (account_number, account_name, balance, currency, bank_name)
         VALUES ($1, $2, $3, $4, $5) RETURNING id, balance`,
        ['Fintech-CB-001', 'Fintech Digital Wallet Central Account', fundAmount, 'RWF', 'Central Bank']
      );
      g2Account = createResult.rows[0];
      g2Balance = 0; // Starting balance
    } else {
      g2Account = g2AccountResult.rows[0];
      g2Balance = parseFloat(g2Account.balance) || 0;
    }

    const newG2Balance = g2Balance + fundAmount;

    // Start transaction
    await query('BEGIN');

    try {
      // Update G2 account balance
      await query(
        'UPDATE g2_central_account SET balance = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [newG2Balance, g2Account.id]
      );

      // Record transaction
      await query(
        `INSERT INTO g2_account_transactions 
         (g2_account_id, transaction_type, amount, balance_before, balance_after, description)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          g2Account.id,
          'InitialFunding',
          fundAmount,
          g2Balance,
          newG2Balance,
          description || `Fund transfer from Central Bank to G2 account`
        ]
      );

      await query('COMMIT');

      res.json({
        message: 'G2 Central Bank Account funded successfully',
        accountId: g2Account.id,
        previousBalance: g2Balance,
        newBalance: newG2Balance,
        amount: fundAmount
      });
    } catch (error) {
      await query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Fund G2 account error:', error);
    res.status(500).json({ error: 'Failed to fund G2 account' });
  }
});

// Get G2 account transaction history
router.get('/transactions', async (req, res) => {
  try {
    const { limit = 100, offset = 0 } = req.query;

    const result = await query(
      `SELECT gat.*, g2.account_number, g2.account_name
       FROM g2_account_transactions gat
       JOIN g2_central_account g2 ON gat.g2_account_id = g2.id
       ORDER BY gat.created_at DESC
       LIMIT $1 OFFSET $2`,
      [limit, offset]
    );

    res.json({
      transactions: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Get G2 transactions error:', error);
    res.status(500).json({ error: 'Failed to get G2 transactions' });
  }
});

// Get G2 account summary
router.get('/summary', async (req, res) => {
  try {
    const [accountResult, statsResult] = await Promise.all([
      query('SELECT * FROM g2_central_account WHERE is_active = true ORDER BY created_at DESC LIMIT 1'),
      query(`
        SELECT 
          COUNT(*) as total_transactions,
          SUM(CASE WHEN transaction_type = 'Withdrawal' THEN amount ELSE 0 END) as total_withdrawn,
          SUM(CASE WHEN transaction_type = 'InitialFunding' THEN amount ELSE 0 END) as total_funded
        FROM g2_account_transactions
      `)
    ]);

    const account = accountResult.rows[0] || null;
    const stats = statsResult.rows[0] || {};

    res.json({
      account,
      statistics: {
        totalTransactions: parseInt(stats.total_transactions || 0),
        totalWithdrawn: parseFloat(stats.total_withdrawn || 0),
        totalFunded: parseFloat(stats.total_funded || 0),
        currentBalance: account ? parseFloat(account.balance || 0) : 0
      }
    });
  } catch (error) {
    console.error('Get G2 summary error:', error);
    res.status(500).json({ error: 'Failed to get G2 account summary' });
  }
});

// Create/Initialize G2 Central Bank Account
router.post('/create', [
  body('account_number').notEmpty().withMessage('Account number required'),
  body('account_name').optional().isString(),
  body('initial_balance').optional().isFloat({ min: 0 }),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { account_number, account_name, initial_balance } = req.body;

    // Check if account already exists
    const existing = await query(
      'SELECT id FROM g2_central_account WHERE account_number = $1',
      [account_number]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Account number already exists' });
    }

    const result = await query(
      `INSERT INTO g2_central_account (account_number, account_name, balance, currency, bank_name)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [
        account_number,
        account_name || 'Fintech Digital Wallet Central Account',
        initial_balance || 0,
        'RWF',
        'Central Bank'
      ]
    );

    const account = result.rows[0];

    // If initial balance provided, create funding transaction
    if (initial_balance > 0) {
      await query(
        `INSERT INTO g2_account_transactions 
         (g2_account_id, transaction_type, amount, balance_before, balance_after, description)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          account.id,
          'InitialFunding',
          initial_balance,
          0,
          initial_balance,
          'Initial funding from Central Bank'
        ]
      );
    }

    res.status(201).json({
      message: 'G2 Central Bank Account created successfully',
      account
    });
  } catch (error) {
    console.error('Create G2 account error:', error);
    res.status(500).json({ error: 'Failed to create G2 account' });
  }
});

module.exports = router;
