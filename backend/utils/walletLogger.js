const { query } = require('../database/connection');

async function logWalletChange(userId, transactionId, previousBalance, newBalance, changeType) {
  const changeAmount = parseFloat(newBalance) - parseFloat(previousBalance);
  
  await query(
    `INSERT INTO wallet_logs (user_id, transaction_id, previous_balance, new_balance, change_amount, change_type)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [userId, transactionId, previousBalance, newBalance, changeAmount, changeType]
  );
}

module.exports = { logWalletChange };
