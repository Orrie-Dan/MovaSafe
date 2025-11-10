const { Pool } = require('pg');
const path = require('path');

// Load .env file from backend directory
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// Validate required environment variables
const dbPassword = process.env.DB_PASSWORD;
if (!dbPassword) {
  console.error('❌ Error: DB_PASSWORD is not set in .env file');
  console.error('Please create a .env file in the backend directory with:');
  console.error('DB_PASSWORD=Mustaf@123');
  process.exit(1);
}

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5433,
  database: process.env.DB_NAME || 'wallet',
  user: process.env.DB_USER || 'postgres',
  password: dbPassword,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000, // 5 second connection timeout
  // Note: query_timeout and statement_timeout are PostgreSQL session settings,
  // not pool settings. They need to be set per connection.
});

// Test connection at startup
(async () => {
  try {
    const testClient = await pool.connect();
    await testClient.query('SELECT NOW()');
    testClient.release();
    console.log('✅ Database connection pool initialized successfully');
  } catch (err) {
    console.error('❌ Failed to connect to database:', err.message);
    console.error('❌ Please check:');
    console.error('   1. PostgreSQL is running');
    console.error('   2. Database credentials in .env are correct');
    console.error('   3. Database "wallet" exists');
    process.exit(1);
  }
})();

pool.on('error', (err) => {
  console.error('❌ Unexpected error on idle client', err);
  // Don't exit on idle client errors, just log them
});

// Helper function to execute queries with timeout protection
const query = async (text, params) => {
  const start = Date.now();
  const queryTimeout = 8000; // 8 second query timeout (reduced for faster failure)
  
  let timeoutId;
  let queryAborted = false;
  
  try {
    // Create timeout promise that will reject if query takes too long
    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = setTimeout(() => {
        queryAborted = true;
        reject(new Error('Query timeout'));
      }, queryTimeout);
    });

    // Execute query using pool.query (simpler and more reliable)
    const queryPromise = pool.query(text, params);
    
    // Race between query and timeout
    const res = await Promise.race([queryPromise, timeoutPromise]);
    
    // Clear timeout if query completed
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    
    const duration = Date.now() - start;
    if (duration > 2000) {
      console.warn(`⚠️ Slow query: ${duration}ms`, { text: text.substring(0, 100) });
    }
    return res;
  } catch (error) {
    const duration = Date.now() - start;
    
    // Clear timeout if still active
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    
    if (error.message === 'Query timeout' || queryAborted) {
      console.error(`❌ Query timeout after ${duration}ms`, { text: text.substring(0, 100) });
      throw new Error('Database query timed out. Please try again.');
    }
    
    // Check for connection errors
    if (error.code === 'ECONNREFUSED' || error.code === 'ETIMEDOUT' || error.message.includes('connect')) {
      console.error(`❌ Database connection error after ${duration}ms:`, error.message);
      throw new Error('Database connection error. Please check if PostgreSQL is running.');
    }
    
    console.error('Query error', { text: text.substring(0, 100), error: error.message, code: error.code, duration });
    throw error;
  }
};

module.exports = { pool, query };
