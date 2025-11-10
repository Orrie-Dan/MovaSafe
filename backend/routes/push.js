const express = require('express');
const { query } = require('../database/connection');
const { authenticate } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// Register push notification token
router.post('/register', [
  body('token').notEmpty().withMessage('Token is required'),
  body('platform').isIn(['ios', 'android', 'web']).withMessage('Platform must be ios, android, or web'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { token, platform, deviceId } = req.body;
    const userId = req.user.id;

    // Check if token already exists
    const existing = await query(
      'SELECT id FROM push_tokens WHERE user_id = $1 AND token = $2',
      [userId, token]
    );

    if (existing.rows.length === 0) {
      await query(
        `INSERT INTO push_tokens (user_id, token, platform, device_id)
         VALUES ($1, $2, $3, $4)`,
        [userId, token, platform, deviceId || null]
      );
    } else {
      // Update existing token
      await query(
        `UPDATE push_tokens 
         SET platform = $1, device_id = $2, updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $3 AND token = $4`,
        [platform, deviceId || null, userId, token]
      );
    }

    res.json({ message: 'Push token registered successfully' });
  } catch (error) {
    console.error('Push token registration error:', error);
    res.status(500).json({ error: 'Failed to register push token' });
  }
});

// Remove push notification token
router.post('/unregister', [
  body('token').notEmpty().withMessage('Token is required'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { token } = req.body;
    const userId = req.user.id;

    await query(
      'DELETE FROM push_tokens WHERE user_id = $1 AND token = $2',
      [userId, token]
    );

    res.json({ message: 'Push token removed successfully' });
  } catch (error) {
    console.error('Push token removal error:', error);
    res.status(500).json({ error: 'Failed to remove push token' });
  }
});

// Get user's push tokens
router.get('/tokens', async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await query(
      'SELECT id, token, platform, device_id, created_at FROM push_tokens WHERE user_id = $1',
      [userId]
    );

    res.json({ tokens: result.rows });
  } catch (error) {
    console.error('Get push tokens error:', error);
    res.status(500).json({ error: 'Failed to get push tokens' });
  }
});

module.exports = router;
