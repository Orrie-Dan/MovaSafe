const express = require('express');
const { query } = require('../database/connection');
const { authenticate } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Setup 2FA (Generate secret and QR code)
router.post('/setup', async (req, res) => {
  try {
    const userId = req.user.id;

    // Check if 2FA already enabled
    const existing = await query(
      'SELECT enabled FROM user_2fa WHERE user_id = $1',
      [userId]
    );

    if (existing.rows.length > 0 && existing.rows[0].enabled) {
      return res.status(400).json({ error: '2FA is already enabled' });
    }

    // Generate secret
    const secret = speakeasy.generateSecret({
      name: `Fintech Wallet (${req.user.email})`,
      issuer: 'Fintech Digital Wallet',
    });

    // Generate backup codes
    const backupCodes = Array.from({ length: 10 }, () => 
      Math.random().toString(36).substring(2, 10).toUpperCase()
    );

    // Save or update 2FA record
    await query(
      `INSERT INTO user_2fa (user_id, secret, backup_codes, enabled)
       VALUES ($1, $2, $3, false)
       ON CONFLICT (user_id) 
       DO UPDATE SET secret = $2, backup_codes = $3, enabled = false, updated_at = CURRENT_TIMESTAMP`,
      [userId, secret.base32, backupCodes]
    );

    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    res.json({
      secret: secret.base32,
      qrCode: qrCodeUrl,
      backupCodes,
      message: 'Scan QR code with authenticator app (Google Authenticator, Authy, etc.)',
    });
  } catch (error) {
    console.error('2FA setup error:', error);
    res.status(500).json({ error: 'Failed to setup 2FA' });
  }
});

// Verify and enable 2FA
router.post('/verify', [
  body('token').isLength({ min: 6, max: 6 }).withMessage('Token must be 6 digits'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { token } = req.body;
    const userId = req.user.id;

    // Get user's 2FA secret
    const result = await query(
      'SELECT secret, backup_codes FROM user_2fa WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: '2FA not set up. Please setup first.' });
    }

    const { secret, backup_codes } = result.rows[0];

    // Verify token
    const verified = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window: 2, // Allow 2 time steps (60 seconds)
    });

    // Check backup codes if token verification fails
    let backupUsed = null;
    if (!verified && backup_codes && backup_codes.includes(token)) {
      verified = true;
      backupUsed = token;
      // Remove used backup code
      const updatedCodes = backup_codes.filter(code => code !== token);
      await query(
        'UPDATE user_2fa SET backup_codes = $1 WHERE user_id = $2',
        [updatedCodes, userId]
      );
    }

    if (!verified) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    // Enable 2FA
    await query(
      'UPDATE user_2fa SET enabled = true, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1',
      [userId]
    );

    res.json({
      message: '2FA enabled successfully',
      backupUsed: backupUsed !== null,
    });
  } catch (error) {
    console.error('2FA verify error:', error);
    res.status(500).json({ error: 'Failed to verify 2FA' });
  }
});

// Disable 2FA
router.post('/disable', [
  body('token').isLength({ min: 6, max: 6 }).withMessage('Token must be 6 digits'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { token } = req.body;
    const userId = req.user.id;

    // Get user's 2FA secret
    const result = await query(
      'SELECT secret, backup_codes FROM user_2fa WHERE user_id = $1 AND enabled = true',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(400).json({ error: '2FA is not enabled' });
    }

    const { secret, backup_codes } = result.rows[0];

    // Verify token
    let verified = speakeasy.totp.verify({
      secret,
      encoding: 'base32',
      token,
      window: 2,
    });

    // Check backup codes
    if (!verified && backup_codes && backup_codes.includes(token)) {
      verified = true;
    }

    if (!verified) {
      return res.status(401).json({ error: 'Invalid token' });
    }

    // Disable 2FA
    await query(
      'UPDATE user_2fa SET enabled = false, updated_at = CURRENT_TIMESTAMP WHERE user_id = $1',
      [userId]
    );

    res.json({ message: '2FA disabled successfully' });
  } catch (error) {
    console.error('2FA disable error:', error);
    res.status(500).json({ error: 'Failed to disable 2FA' });
  }
});

// Get 2FA status
router.get('/status', async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await query(
      'SELECT enabled, backup_codes FROM user_2fa WHERE user_id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.json({ enabled: false, setup: false });
    }

    res.json({
      enabled: result.rows[0].enabled,
      setup: true,
      backupCodesRemaining: result.rows[0].backup_codes ? result.rows[0].backup_codes.length : 0,
    });
  } catch (error) {
    console.error('Get 2FA status error:', error);
    res.status(500).json({ error: 'Failed to get 2FA status' });
  }
});

module.exports = router;
