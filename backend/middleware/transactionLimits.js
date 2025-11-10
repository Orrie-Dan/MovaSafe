const { query } = require('../database/connection');

// Check transaction limits
const checkTransactionLimit = async (userId, limitType, amount) => {
  try {
    // Get system default limits
    const settingsResult = await query(
      `SELECT setting_value FROM system_settings 
       WHERE setting_key = $1`,
      [`daily_${limitType}_limit`]
    );

    let defaultLimit = 1000000; // Default 1 million RWF
    if (settingsResult.rows.length > 0) {
      defaultLimit = parseFloat(settingsResult.rows[0].setting_value) || 1000000;
    }

    // Get user's current usage for today
    const today = new Date().toISOString().split('T')[0];
    const limitResult = await query(
      `SELECT limit_amount, current_usage, reset_date 
       FROM transaction_limits 
       WHERE user_id = $1 AND limit_type = $2 AND reset_date = $3`,
      [userId, `daily_${limitType}`, today]
    );

    let limitAmount = defaultLimit;
    let currentUsage = 0;

    if (limitResult.rows.length > 0) {
      limitAmount = parseFloat(limitResult.rows[0].limit_amount) || defaultLimit;
      currentUsage = parseFloat(limitResult.rows[0].current_usage) || 0;
    } else {
      // Create new limit record for today
      await query(
        `INSERT INTO transaction_limits (user_id, limit_type, limit_amount, current_usage, reset_date)
         VALUES ($1, $2, $3, 0, $4)`,
        [userId, `daily_${limitType}`, defaultLimit, today]
      );
    }

    const newUsage = currentUsage + amount;

    if (newUsage > limitAmount) {
      return {
        allowed: false,
        limit: limitAmount,
        used: currentUsage,
        remaining: Math.max(0, limitAmount - currentUsage),
        requested: amount,
      };
    }

    // Update usage
    await query(
      `UPDATE transaction_limits 
       SET current_usage = $1, updated_at = CURRENT_TIMESTAMP 
       WHERE user_id = $2 AND limit_type = $3 AND reset_date = $4`,
      [newUsage, userId, `daily_${limitType}`, today]
    );

    return {
      allowed: true,
      limit: limitAmount,
      used: newUsage,
      remaining: limitAmount - newUsage,
    };
  } catch (error) {
    console.error('Transaction limit check error:', error);
    // Allow transaction if limit check fails (fail open)
    return { allowed: true, error: 'Limit check failed' };
  }
};

// Check single transaction amount limit
const checkAmountLimit = async (transactionType, amount) => {
  try {
    let settingKey;
    if (transactionType === 'deposit') {
      settingKey = 'max_deposit';
    } else if (transactionType === 'withdrawal') {
      settingKey = 'max_withdrawal';
    } else if (transactionType === 'transfer') {
      settingKey = 'daily_transfer_limit'; // Use daily limit for transfers
    } else {
      return { allowed: true };
    }

    const result = await query(
      `SELECT setting_value FROM system_settings WHERE setting_key = $1`,
      [settingKey]
    );

    if (result.rows.length === 0) {
      return { allowed: true }; // No limit set
    }

    const maxAmount = parseFloat(result.rows[0].setting_value) || Infinity;

    if (amount > maxAmount) {
      return {
        allowed: false,
        maxAmount,
        requested: amount,
      };
    }

    return { allowed: true, maxAmount };
  } catch (error) {
    console.error('Amount limit check error:', error);
    return { allowed: true };
  }
};

// Middleware to check limits before transaction
const checkLimits = (limitType) => {
  return async (req, res, next) => {
    try {
      console.log(`🔒 Checking transaction limits for ${limitType}...`);
      const userId = req.user?.id;
      const amount = parseFloat(req.body.amount) || 0;

      if (!userId) {
        console.error('❌ No user ID in request');
        return res.status(401).json({ error: 'Authentication required' });
      }

      if (amount <= 0) {
        console.error('❌ Invalid amount:', amount);
        return res.status(400).json({ error: 'Amount must be greater than 0' });
      }

      // Check amount limit
      const amountCheck = await checkAmountLimit(limitType, amount);
      if (!amountCheck.allowed) {
        console.log('❌ Amount limit exceeded:', amountCheck);
        return res.status(400).json({
          error: `Transaction amount exceeds maximum limit of ${amountCheck.maxAmount.toLocaleString()} RWF`,
        });
      }

      // Check daily limit
      const limitCheck = await checkTransactionLimit(userId, limitType, amount);
      if (!limitCheck.allowed) {
        console.log('❌ Daily limit exceeded:', limitCheck);
        return res.status(400).json({
          error: `Daily ${limitType} limit exceeded`,
          limit: limitCheck.limit,
          used: limitCheck.used,
          remaining: limitCheck.remaining,
        });
      }

      console.log('✅ Transaction limits passed:', limitCheck);
      req.transactionLimits = limitCheck;
      next();
    } catch (error) {
      console.error('❌ Limit middleware error:', error);
      console.error('❌ Error stack:', error.stack);
      // Continue if limit check fails (fail open for better UX)
      // But log the error for investigation
      next();
    }
  };
};

module.exports = {
  checkTransactionLimit,
  checkAmountLimit,
  checkLimits,
};
