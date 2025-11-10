const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors({
  origin: '*', // Allow all origins in development
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Request timeout middleware
app.use((req, res, next) => {
  req.setTimeout(60000); // 60 seconds
  res.setTimeout(60000);
  next();
});

// Request logging middleware (for debugging)
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`📥 [${timestamp}] ${req.method} ${req.path} from ${req.ip || req.connection.remoteAddress}`);
  console.log(`📥 Headers:`, JSON.stringify(req.headers, null, 2));
  if (req.body && Object.keys(req.body).length > 0) {
    // Log body but hide sensitive data
    const safeBody = { ...req.body };
    if (safeBody.password) safeBody.password = '***';
    if (safeBody.pin) safeBody.pin = '***';
    console.log(`📥 Body:`, JSON.stringify(safeBody, null, 2));
  }
  next();
});

// Routes
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);
console.log('✅ Auth routes registered at /api/auth');
app.use('/api/wallet', require('./routes/wallet'));
app.use('/api/kyc', require('./routes/kyc'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/g2account', require('./routes/g2account'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/2fa', require('./routes/2fa'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/push', require('./routes/push'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Wallet API is running' });
});

// Quick connection test endpoint
app.get('/api/test', async (req, res) => {
  try {
    const { query } = require('./database/connection');
    const result = await query('SELECT NOW() as current_time');
    res.json({ 
      status: 'OK', 
      message: 'Backend and database are working',
      database_time: result.rows[0].current_time
    });
  } catch (error) {
    res.status(500).json({ 
      status: 'ERROR', 
      message: 'Database connection failed',
      error: error.message 
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.message);
  console.error('Error stack:', err.stack);
  
  // Handle multer errors
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ 
      error: 'File size too large. Maximum size is 20MB per file.' 
    });
  }
  
  // Handle other multer errors
  if (err.name === 'MulterError') {
    return res.status(400).json({ 
      error: err.message || 'File upload error',
      code: err.code
    });
  }
  
  res.status(500).json({ 
    error: 'Something went wrong!',
    details: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📱 API available at http://localhost:${PORT}/api`);
  console.log(`🌐 Network: http://0.0.0.0:${PORT}/api`);
  console.log(`📱 Update mobile/src/config.js with your computer's IP address`);
});
