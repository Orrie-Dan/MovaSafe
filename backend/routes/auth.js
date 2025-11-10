const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../database/connection');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// Log when auth routes are loaded
console.log('✅ Auth routes loaded: /register, /login, /me, /change-password, /set-pin');

// Register
router.post('/register', [
  body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('email').isEmail().withMessage('Valid email required'),
  body('phone').matches(/^\+?\d{10,15}$/).withMessage('Valid phone number required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('pin').optional().isLength({ min: 4, max: 6 }).withMessage('PIN must be 4-6 digits'),
  body('pin').optional().matches(/^\d+$/).withMessage('PIN must contain only numbers'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, email, phone, password, pin } = req.body;
    const role = 'Wallet Client'; // All users are Wallet Clients

    // Check if user exists
    const existingUser = await query(
      'SELECT id FROM users WHERE email = $1 OR phone = $2',
      [email, phone]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({ error: 'User already exists with this email or phone' });
    }

    // Hash password
    console.log('🔐 Hashing password...');
    const passwordHash = await bcrypt.hash(password, 10);

    // Hash PIN if provided
    let pinHash = null;
    if (pin) {
      console.log('🔐 Hashing transaction PIN...');
      pinHash = await bcrypt.hash(pin, 10);
    }

    // Create user
    console.log('💾 Creating user in database...');
    const result = await query(
      `INSERT INTO users (name, email, phone, password_hash, role, transaction_pin)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, name, email, phone, role, balance, kyc_verified`,
      [name, email, phone, passwordHash, role, pinHash]
    );
    console.log('✅ User created successfully');

    const user = result.rows[0];

    // Generate token
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    const userObj = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      balance: user.balance,
      kyc_verified: user.kyc_verified
    };

    // Send welcome email notification (async, don't wait)
    // Do this after sending response to avoid blocking
    setImmediate(() => {
      try {
        const { sendNotifications } = require('../utils/notificationService');
        sendNotifications('welcome', {
          email: user.email,
          name: user.name,
        }).catch(err => console.error('Notification error:', err));
      } catch (err) {
        console.error('Notification setup error:', err);
      }
    });

    console.log('✅ Registration successful for:', email);
    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: userObj
    });
  } catch (error) {
    console.error('❌ Registration error:', error);
    console.error('❌ Error details:', error.message, error.stack);
    res.status(500).json({ error: 'Registration failed: ' + error.message });
  }
});

// Login
router.post('/login', [
  body('email').isEmail().withMessage('Valid email required'),
  body('password').notEmpty().withMessage('Password required'),
], async (req, res) => {
  const startTime = Date.now();
  const requestId = Date.now();
  try {
    console.log(`🔐 [${requestId}] Login attempt started for:`, req.body.email);
    console.log(`🔐 [${requestId}] Request received at:`, new Date().toISOString());
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Find user - query function already has timeout protection
    console.log(`📊 [${requestId}] Querying database for user:`, email);
    const queryStart = Date.now();
    let result;
    try {
      result = await query(
        'SELECT id, name, email, phone, password_hash, role, balance, kyc_verified FROM users WHERE email = $1',
        [email]
      );
      const queryDuration = Date.now() - queryStart;
      console.log(`✅ [${requestId}] Database query completed in ${queryDuration}ms`);
    } catch (dbError) {
      const queryDuration = Date.now() - queryStart;
      console.error(`❌ [${requestId}] Database query error after ${queryDuration}ms:`, dbError.message);
      console.error(`❌ [${requestId}] Error stack:`, dbError.stack);
      
      // Return appropriate error response
      if (dbError.message.includes('timeout') || dbError.message.includes('timed out')) {
        return res.status(504).json({ 
          error: 'Database connection timeout. Please check your connection and try again.',
          code: 'DB_TIMEOUT'
        });
      }
      if (dbError.message.includes('connection') || dbError.message.includes('ECONNREFUSED') || dbError.message.includes('PostgreSQL')) {
        return res.status(503).json({ 
          error: 'Database connection error. Please check if PostgreSQL is running.',
          code: 'DB_CONNECTION_ERROR'
        });
      }
      
      // For other database errors, return 500
      console.error('❌ Unexpected database error:', dbError);
      return res.status(500).json({ 
        error: 'Database error. Please try again later.',
        code: 'DB_ERROR'
      });
    }

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = result.rows[0];

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate token
    if (!process.env.JWT_SECRET) {
      console.error('❌ JWT_SECRET not set in environment');
      return res.status(500).json({ error: 'Server configuration error' });
    }

    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    const duration = Date.now() - startTime;
    console.log(`✅ [${requestId}] Login successful for: ${email} (${duration}ms)`);
    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        balance: user.balance,
        kyc_verified: user.kyc_verified
      }
    });
  } catch (error) {
    const duration = Date.now() - startTime;
    console.error(`❌ [${requestId}] Login error after ${duration}ms:`, error.message);
    console.error(`❌ [${requestId}] Error stack:`, error.stack);
    
    // Handle specific error types
    if (error.message.includes('timeout')) {
      return res.status(504).json({ error: 'Request timeout. Please try again.' });
    }
    if (error.message.includes('connection')) {
      return res.status(503).json({ error: 'Database connection error. Please try again.' });
    }
    
    res.status(500).json({ error: 'Login failed: ' + error.message });
  }
});

// Get current user
const { authenticate } = require('../middleware/auth');
router.get('/me', authenticate, async (req, res) => {
  res.json({ user: req.user });
});

// Change password
router.post('/change-password', authenticate, [
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword').isLength({ min: 6 }).withMessage('New password must be at least 6 characters'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { currentPassword, newPassword } = req.body;
    const userId = req.user.id;

    // Get user's current password hash
    const result = await query(
      'SELECT password_hash FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Verify current password
    const isValid = await bcrypt.compare(currentPassword, result.rows[0].password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Current password is incorrect' });
    }

    // Hash new password
    const newPasswordHash = await bcrypt.hash(newPassword, 10);

    // Update password
    await query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [newPasswordHash, userId]
    );

    console.log('✅ Password changed successfully for user:', userId);
    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('❌ Change password error:', error);
    res.status(500).json({ error: 'Failed to change password' });
  }
});

// Set transaction PIN
router.post('/set-pin', authenticate, [
  body('pin').isLength({ min: 4, max: 6 }).withMessage('PIN must be 4-6 digits'),
  body('pin').matches(/^\d+$/).withMessage('PIN must contain only numbers'),
], async (req, res) => {
  console.log('🔐 Set PIN route handler called');
  console.log('📋 Request body:', req.body);
  console.log('👤 User:', req.user?.id);
  try {
    console.log('🔐 Set PIN request received for user:', req.user.id);
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      console.log('❌ Validation errors:', errors.array());
      return res.status(400).json({ errors: errors.array() });
    }

    const { pin } = req.body;
    const userId = req.user.id;

    // Hash PIN
    const pinHash = await bcrypt.hash(pin, 10);

    // Update transaction PIN
    await query(
      'UPDATE users SET transaction_pin = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [pinHash, userId]
    );

    console.log('✅ Transaction PIN set successfully for user:', userId);
    res.json({ message: 'Transaction PIN set successfully' });
  } catch (error) {
    console.error('❌ Set PIN error:', error);
    res.status(500).json({ error: 'Failed to set transaction PIN' });
  }
});

module.exports = router;
