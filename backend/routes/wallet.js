const express = require('express');
const { query } = require('../database/connection');
const { authenticate } = require('../middleware/auth');
const { logWalletChange } = require('../utils/walletLogger');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// Get wallet balance
router.get('/balance', authenticate, async (req, res) => {
  try {
    const result = await query(
      'SELECT balance FROM users WHERE id = $1',
      [req.user.id]
    );
    
    res.json({
      balance: parseFloat(result.rows[0].balance) || 0
    });
  } catch (error) {
    console.error('Balance error:', error);
    res.status(500).json({ error: 'Failed to get balance' });
  }
});

// Deposit funds (from G2 Central Bank Account)
router.post('/deposit', authenticate, [
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
], require('../middleware/transactionLimits').checkLimits('deposit'), async (req, res) => {
  try {
    console.log('💰 Deposit attempt for user:', req.user.id);
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const { amount } = req.body;
    const userId = req.user.id;
    const depositAmount = parseFloat(amount);
    console.log('💰 Deposit amount:', depositAmount);

    // Get G2 Central Bank Account
    console.log('📊 Fetching G2 Central Bank Account...');
    const g2AccountResult = await query(
      'SELECT id, balance FROM g2_central_account WHERE is_active = true ORDER BY created_at DESC LIMIT 1'
    );

    if (g2AccountResult.rows.length === 0) {
      console.error('❌ G2 Central Bank account not found');
      return res.status(500).json({ error: 'G2 Central Bank account not configured. Please contact admin.' });
    }

    const g2Account = g2AccountResult.rows[0];
    const g2Balance = parseFloat(g2Account.balance) || 0;
    console.log('✅ G2 Account found. Balance:', g2Balance);

    // Check if G2 account has sufficient funds
    if (g2Balance < depositAmount) {
      return res.status(400).json({ 
        error: 'Insufficient funds in G2 Central Bank account. Please contact support.',
        available: g2Balance
      });
    }

    // Get user current balance
    console.log('📊 Fetching user balance...');
    const userResult = await query('SELECT balance FROM users WHERE id = $1', [userId]);
    if (userResult.rows.length === 0) {
      console.error('❌ User not found:', userId);
      return res.status(404).json({ error: 'User not found' });
    }
    const previousBalance = parseFloat(userResult.rows[0].balance) || 0;
    const newBalance = previousBalance + depositAmount;
    console.log('💰 Balance update:', { previousBalance, depositAmount, newBalance });

    // Calculate new G2 account balance
    const newG2Balance = g2Balance - depositAmount;

    // Start database transaction
    console.log('🔄 Starting database transaction...');
    await query('BEGIN');

    try {
      // Debit from G2 Central Bank Account
      console.log('💳 Debiting from G2 account...');
      await query(
        'UPDATE g2_central_account SET balance = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
        [newG2Balance, g2Account.id]
      );

      // Record G2 account transaction and get its ID
      console.log('📝 Recording G2 account transaction...');
      const g2TransactionResult = await query(
        `INSERT INTO g2_account_transactions 
         (g2_account_id, transaction_type, amount, balance_before, balance_after, description)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [
          g2Account.id,
          'Withdrawal',
          depositAmount,
          g2Balance,
          newG2Balance,
          `Fund transfer to user ${userId} for wallet deposit`
        ]
      );
      const g2TransactionId = g2TransactionResult.rows[0].id;
      console.log('✅ G2 Transaction ID:', g2TransactionId);

      // Credit user wallet
      console.log('💳 Crediting user wallet...');
      await query('UPDATE users SET balance = $1 WHERE id = $2', [newBalance, userId]);

      // Create user transaction record
      console.log('📝 Creating transaction record...');
      const transactionResult = await query(
        `INSERT INTO transactions (type, receiver_id, amount, status, description)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        ['Deposit', userId, depositAmount, 'Completed', 'Deposit from G2 Central Bank Account']
      );

      const transactionId = transactionResult.rows[0].id;
      console.log('✅ Transaction ID:', transactionId);

      // Update G2 transaction with user transaction reference
      console.log('🔗 Linking G2 transaction...');
      await query(
        `UPDATE g2_account_transactions 
         SET user_transaction_id = $1 
         WHERE id = $2`,
        [transactionId, g2TransactionId]
      );

      // Log wallet change
      console.log('📋 Logging wallet change...');
      await logWalletChange(userId, transactionId, previousBalance, newBalance, 'Deposit');

      console.log('✅ Committing transaction...');
      await query('COMMIT');

      // Send notifications (async, don't block response)
      console.log('📧 Sending notifications...');
      setImmediate(async () => {
        try {
          const userResult2 = await query('SELECT name, email, phone FROM users WHERE id = $1', [userId]);
          if (userResult2.rows.length > 0) {
            const user = userResult2.rows[0];
            const { sendNotifications } = require('../utils/notificationService');
            sendNotifications('transaction', {
              email: user.email,
              phone: user.phone,
              name: user.name,
              type: 'Deposit',
              amount: depositAmount,
              balance: newBalance,
            }).catch(err => console.error('Notification error:', err));
          }
        } catch (err) {
          console.error('Notification setup error:', err);
        }
      });

      console.log('✅ Deposit successful!');
      res.json({
        message: 'Deposit successful - Funds transferred from G2 Central Bank Account',
        transactionId,
        newBalance,
        g2AccountBalance: newG2Balance
      });
    } catch (error) {
      console.error('❌ Transaction error, rolling back:', error);
      try {
        await query('ROLLBACK');
      } catch (rollbackError) {
        console.error('❌ Rollback error:', rollbackError);
      }
      throw error;
    }
  } catch (error) {
    console.error('❌ Deposit error:', error);
    console.error('❌ Error stack:', error.stack);
    const errorMessage = error.message || 'Unknown error occurred';
    res.status(500).json({ 
      error: 'Deposit failed: ' + errorMessage,
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Search users by name, email, or phone
router.get('/search-users', authenticate, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) {
      return res.json({ users: [] });
    }

    const searchTerm = `%${q.toLowerCase()}%`;
    const result = await query(
      `SELECT id, name, email, phone, role 
       FROM users 
       WHERE role != 'Admin' 
         AND (LOWER(name) LIKE $1 OR LOWER(email) LIKE $1 OR phone LIKE $1)
       ORDER BY name
       LIMIT 10`,
      [searchTerm]
    );

    res.json({ users: result.rows });
  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({ error: 'Failed to search users' });
  }
});

// P2P Transfer
router.post('/transfer', authenticate, [
  body('receiverId').notEmpty().withMessage('Receiver identifier is required'),
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('pin').optional().isLength({ min: 4, max: 6 }).withMessage('PIN must be 4-6 digits'),
], require('../middleware/transactionLimits').checkLimits('transfer'), async (req, res) => {
  try {
    console.log('💸 Transfer attempt for user:', req.user.id);
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const { receiverId, amount, pin } = req.body;
    const senderId = req.user.id;

    // Check if sender is KYC verified
    console.log('🔍 Checking KYC verification status...');
    const senderCheck = await query('SELECT kyc_verified FROM users WHERE id = $1', [senderId]);
    if (senderCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Sender not found' });
    }
    
    const isVerified = senderCheck.rows[0].kyc_verified;
    if (!isVerified) {
      console.log('❌ Transfer blocked: User not KYC verified');
      return res.status(403).json({ 
        error: 'KYC verification required. Please complete KYC verification before transferring money. You can still make deposits.',
        requiresKYC: true
      });
    }
    console.log('✅ User is KYC verified');

    // Verify PIN if set
    if (req.user.transaction_pin) {
      const bcrypt = require('bcryptjs');
      const userResult = await query('SELECT transaction_pin FROM users WHERE id = $1', [senderId]);
      if (!userResult.rows[0].transaction_pin || !pin) {
        return res.status(400).json({ error: 'Transaction PIN required' });
      }
      const isValidPin = await bcrypt.compare(pin, userResult.rows[0].transaction_pin);
      if (!isValidPin) {
        return res.status(401).json({ error: 'Invalid transaction PIN' });
      }
    }

    // Get sender balance
    const senderResult = await query('SELECT balance FROM users WHERE id = $1', [senderId]);
    const senderBalance = parseFloat(senderResult.rows[0].balance) || 0;

    if (senderBalance < parseFloat(amount)) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    // Find receiver by UUID, email, or phone
    let receiverResult;
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(receiverId);
    
    if (isUUID) {
      // Search by UUID
      receiverResult = await query('SELECT id, balance, name FROM users WHERE id = $1', [receiverId]);
    } else if (receiverId.includes('@')) {
      // Search by email
      receiverResult = await query('SELECT id, balance, name FROM users WHERE email = $1', [receiverId]);
    } else {
      // Search by phone (remove + if present for matching)
      const phoneSearch = receiverId.startsWith('+') ? receiverId : `+${receiverId}`;
      receiverResult = await query(
        'SELECT id, balance, name FROM users WHERE phone = $1 OR phone = $2',
        [receiverId, phoneSearch]
      );
    }

    if (receiverResult.rows.length === 0) {
      return res.status(404).json({ error: 'Receiver not found. Please check the name, email, or phone number.' });
    }

    const receiver = receiverResult.rows[0];
    const actualReceiverId = receiver.id;

    const receiverBalance = parseFloat(receiver.balance) || 0;
    const newSenderBalance = senderBalance - parseFloat(amount);
    const newReceiverBalance = receiverBalance + parseFloat(amount);

    // Check if trying to transfer to self
    if (senderId === actualReceiverId) {
      return res.status(400).json({ error: 'Cannot transfer to yourself' });
    }

    // Start transaction
    await query('BEGIN');

    try {
      // Update sender balance
      await query('UPDATE users SET balance = $1 WHERE id = $2', [newSenderBalance, senderId]);

      // Update receiver balance
      await query('UPDATE users SET balance = $1 WHERE id = $2', [newReceiverBalance, actualReceiverId]);

      // Create transaction record
      const transactionResult = await query(
        `INSERT INTO transactions (type, sender_id, receiver_id, amount, status, description)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        ['Transfer', senderId, actualReceiverId, amount, 'Completed', `Transfer to ${receiver.name || receiverId}`]
      );

      const transactionId = transactionResult.rows[0].id;

      // Log wallet changes
      await logWalletChange(senderId, transactionId, senderBalance, newSenderBalance, 'Transfer Out');
      await logWalletChange(actualReceiverId, transactionId, receiverBalance, newReceiverBalance, 'Transfer In');

      await query('COMMIT');

      // Send notifications (async, don't block response)
      setImmediate(async () => {
        try {
          const senderResult = await query('SELECT name, email, phone FROM users WHERE id = $1', [senderId]);
          const receiverResult = await query('SELECT name, email, phone FROM users WHERE id = $1', [actualReceiverId]);
          
          if (senderResult.rows.length > 0 && receiverResult.rows.length > 0) {
            const sender = senderResult.rows[0];
            const receiver = receiverResult.rows[0];
            const { sendNotifications } = require('../utils/notificationService');
            
            // Notify sender
            sendNotifications('transaction', {
              email: sender.email,
              phone: sender.phone,
              name: sender.name,
              type: 'Transfer Out',
              amount: parseFloat(amount),
              balance: newSenderBalance,
            }).catch(err => console.error('Notification error:', err));
            
            // Notify receiver
            sendNotifications('transaction', {
              email: receiver.email,
              phone: receiver.phone,
              name: receiver.name,
              type: 'Transfer In',
              amount: parseFloat(amount),
              balance: newReceiverBalance,
            }).catch(err => console.error('Notification error:', err));
          }
        } catch (err) {
          console.error('Notification setup error:', err);
        }
      });

      console.log('✅ Transfer successful!');
      res.json({
        message: 'Transfer successful',
        transactionId,
        newBalance: newSenderBalance
      });
    } catch (error) {
      await query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Transfer error:', error);
    res.status(500).json({ error: 'Transfer failed' });
  }
});

// Withdrawal request (simulated - in production, integrate with MTN/Airtel API)
router.post('/withdraw', authenticate, [
  body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0'),
  body('pin').optional().isLength({ min: 4, max: 6 }).withMessage('PIN must be 4-6 digits'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { amount, pin } = req.body;
    const userId = req.user.id;

    // Verify PIN
    const bcrypt = require('bcryptjs');
    const userResult = await query('SELECT balance, transaction_pin FROM users WHERE id = $1', [userId]);
    if (!userResult.rows[0].transaction_pin || !pin) {
      return res.status(400).json({ error: 'Transaction PIN required' });
    }
    const isValidPin = await bcrypt.compare(pin, userResult.rows[0].transaction_pin);
    if (!isValidPin) {
      return res.status(401).json({ error: 'Invalid transaction PIN' });
    }

    const currentBalance = parseFloat(userResult.rows[0].balance) || 0;

    if (currentBalance < parseFloat(amount)) {
      return res.status(400).json({ error: 'Insufficient balance' });
    }

    const newBalance = currentBalance - parseFloat(amount);

    // Start transaction
    await query('BEGIN');

    try {
      // Update balance
      await query('UPDATE users SET balance = $1 WHERE id = $2', [newBalance, userId]);

      // Create transaction record
      const transactionResult = await query(
        `INSERT INTO transactions (type, sender_id, amount, status, description)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        ['Withdrawal', userId, amount, 'Pending', 'Withdrawal to mobile money']
      );

      const transactionId = transactionResult.rows[0].id;

      // Log wallet change
      await logWalletChange(userId, transactionId, currentBalance, newBalance, 'Withdrawal');

      await query('COMMIT');

      res.json({
        message: 'Withdrawal request submitted',
        transactionId,
        newBalance
      });
    } catch (error) {
      await query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Withdrawal error:', error);
    res.status(500).json({ error: 'Withdrawal failed' });
  }
});

// Get transaction history
router.get('/transactions', authenticate, async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    const userId = req.user.id;

    // Optimized query with indexes
    const result = await query(
      `SELECT t.id, t.type, t.sender_id, t.receiver_id, t.amount, 
              t.commission, t.status, t.description, t.timestamp,
              u1.name as sender_name, u1.phone as sender_phone,
              u2.name as receiver_name, u2.phone as receiver_phone
       FROM transactions t
       LEFT JOIN users u1 ON t.sender_id = u1.id
       LEFT JOIN users u2 ON t.receiver_id = u2.id
       WHERE t.sender_id = $1 OR t.receiver_id = $1
       ORDER BY t.timestamp DESC
       LIMIT $2 OFFSET $3`,
      [userId, Math.min(parseInt(limit) || 50, 100), parseInt(offset) || 0]
    );

    res.json({
      transactions: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('Transaction history error:', error);
    res.status(500).json({ error: 'Failed to get transaction history' });
  }
});

module.exports = router;
