const express = require('express');
const { query } = require('../database/connection');
const { authenticate, requireRole } = require('../middleware/auth');
const { body, validationResult } = require('express-validator');

const router = express.Router();

// All routes require Admin authentication
router.use(authenticate);
router.use(requireRole('Admin'));

// Get all settings
router.get('/', async (req, res) => {
  try {
    const result = await query(
      'SELECT * FROM system_settings ORDER BY category, setting_key'
    );

    const settings = {};
    result.rows.forEach(row => {
      settings[row.setting_key] = {
        value: row.setting_value,
        description: row.description,
        category: row.category,
        updated_at: row.updated_at,
      };
    });

    res.json({ settings });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Failed to get settings' });
  }
});

// Get setting by key
router.get('/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const result = await query(
      'SELECT * FROM system_settings WHERE setting_key = $1',
      [key]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Setting not found' });
    }

    res.json({ setting: result.rows[0] });
  } catch (error) {
    console.error('Get setting error:', error);
    res.status(500).json({ error: 'Failed to get setting' });
  }
});

// Update setting
router.put('/:key', [
  body('value').notEmpty().withMessage('Value is required'),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { key } = req.params;
    const { value, description } = req.body;

    // Check if setting exists
    const existing = await query(
      'SELECT id FROM system_settings WHERE setting_key = $1',
      [key]
    );

    if (existing.rows.length === 0) {
      // Create new setting
      await query(
        `INSERT INTO system_settings (setting_key, setting_value, description, updated_by)
         VALUES ($1, $2, $3, $4)`,
        [key, value, description || null, req.user.id]
      );
    } else {
      // Update existing setting
      await query(
        `UPDATE system_settings 
         SET setting_value = $1, description = COALESCE($2, description), updated_by = $3, updated_at = CURRENT_TIMESTAMP
         WHERE setting_key = $4`,
        [value, description, req.user.id, key]
      );
    }

    res.json({ message: 'Setting updated successfully', key, value });
  } catch (error) {
    console.error('Update setting error:', error);
    res.status(500).json({ error: 'Failed to update setting' });
  }
});

// Get default settings (for initialization)
router.post('/initialize', async (req, res) => {
  try {
    const defaultSettings = [
      { key: 'commission_rate', value: '10', description: 'Default commission rate (%)', category: 'financial' },
      { key: 'min_deposit', value: '100', description: 'Minimum deposit amount (RWF)', category: 'financial' },
      { key: 'max_deposit', value: '10000000', description: 'Maximum deposit amount (RWF)', category: 'financial' },
      { key: 'min_withdrawal', value: '100', description: 'Minimum withdrawal amount (RWF)', category: 'financial' },
      { key: 'max_withdrawal', value: '5000000', description: 'Maximum withdrawal amount (RWF)', category: 'financial' },
      { key: 'daily_deposit_limit', value: '1000000', description: 'Daily deposit limit per user (RWF)', category: 'limits' },
      { key: 'daily_withdrawal_limit', value: '500000', description: 'Daily withdrawal limit per user (RWF)', category: 'limits' },
      { key: 'daily_transfer_limit', value: '200000', description: 'Daily transfer limit per user (RWF)', category: 'limits' },
      { key: 'transaction_pin_required', value: 'true', description: 'Require transaction PIN for withdrawals', category: 'security' },
      { key: 'kyc_required', value: 'false', description: 'Require KYC verification for transactions', category: 'security' },
      { key: 'email_notifications', value: 'true', description: 'Enable email notifications', category: 'notifications' },
      { key: 'sms_notifications', value: 'true', description: 'Enable SMS notifications', category: 'notifications' },
      { key: 'push_notifications', value: 'true', description: 'Enable push notifications', category: 'notifications' },
    ];

    const inserted = [];
    for (const setting of defaultSettings) {
      const existing = await query(
        'SELECT id FROM system_settings WHERE setting_key = $1',
        [setting.key]
      );

      if (existing.rows.length === 0) {
        await query(
          `INSERT INTO system_settings (setting_key, setting_value, description, category, updated_by)
           VALUES ($1, $2, $3, $4, $5)`,
          [setting.key, setting.value, setting.description, setting.category, req.user.id]
        );
        inserted.push(setting.key);
      }
    }

    res.json({ 
      message: 'Settings initialized', 
      inserted: inserted.length,
      settings: inserted 
    });
  } catch (error) {
    console.error('Initialize settings error:', error);
    res.status(500).json({ error: 'Failed to initialize settings' });
  }
});

module.exports = router;
