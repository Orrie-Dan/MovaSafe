const fs = require('fs');
const path = require('path');

// Load environment variables first
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const { pool } = require('../database/connection');

async function migrate() {
  try {
    const schemaPath = path.join(__dirname, '../database/schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('🔄 Running database migrations...');
    await pool.query(schema);
    console.log('✅ Database migrations completed successfully!');
    
    // Create default admin user (password: admin123)
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const adminCheck = await pool.query('SELECT id FROM users WHERE email = $1', ['admin@g2.com']);
    if (adminCheck.rows.length === 0) {
      await pool.query(
        `INSERT INTO users (name, email, phone, password_hash, role, kyc_verified) 
         VALUES ($1, $2, $3, $4, $5, $6)`,
        ['Fintech Admin', 'admin@g2.com', '+250788000000', hashedPassword, 'Admin', true]
      );
      console.log('✅ Default admin user created (admin@g2.com / admin123)');
    }

    // Create G2 Central Bank Account (initial balance: 10,000,000 RWF)
    const g2AccountCheck = await pool.query('SELECT id FROM g2_central_account LIMIT 1');
    if (g2AccountCheck.rows.length === 0) {
      const initialBalance = 10000000; // 10 million RWF
      const g2AccountResult = await pool.query(
        `INSERT INTO g2_central_account (account_number, account_name, balance, currency, bank_name)
         VALUES ($1, $2, $3, $4, $5) RETURNING id`,
        ['Fintech-CB-001', 'Fintech Digital Wallet Central Account', initialBalance, 'RWF', 'Central Bank']
      );
      
      const g2AccountId = g2AccountResult.rows[0].id;
      
      // Record initial funding transaction
      await pool.query(
        `INSERT INTO g2_account_transactions 
         (g2_account_id, transaction_type, amount, balance_before, balance_after, description)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          g2AccountId,
          'InitialFunding',
          initialBalance,
          0,
          initialBalance,
          'Initial funding from Central Bank - System Setup'
        ]
      );
      
      console.log(`✅ G2 Central Bank Account created with initial balance: ${initialBalance.toLocaleString()} RWF`);
    }
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

migrate();
