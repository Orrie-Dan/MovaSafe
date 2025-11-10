const express = require('express');
const { query } = require('../database/connection');
const { authenticate, requireRole } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/kyc');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `kyc-${req.user.id}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage: storage,
  limits: { 
    fileSize: 20 * 1024 * 1024, // 20MB limit (increased for high-quality camera photos)
    files: 2, // Allow up to 2 files (ID document + selfie)
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Only images (JPEG, PNG) and PDF files are allowed'));
    }
  }
});

// Submit KYC documents
router.post('/submit', authenticate, 
  upload.fields([
    { name: 'idDocument', maxCount: 1 },
    { name: 'selfie', maxCount: 1 }
  ]), 
  async (req, res) => {
  try {
    const userId = req.user.id;
    
    if (!req.files || !req.files.idDocument || !req.files.selfie) {
      return res.status(400).json({ error: 'Both ID document and selfie are required' });
    }

    const idDocumentPath = req.files.idDocument[0].path;
    const selfiePath = req.files.selfie[0].path;

    // Start transaction
    await query('BEGIN');

    try {
      // Update user with KYC submission status
      await query(
        `UPDATE users 
         SET kyc_verified = false 
         WHERE id = $1`,
        [userId]
      );

      // Store KYC submission record
      // If a submission already exists, update it; otherwise create a new one
      const existingSubmission = await query(
        'SELECT id FROM kyc_submissions WHERE user_id = $1',
        [userId]
      );

      if (existingSubmission.rows.length > 0) {
        // Update existing submission
        await query(
          `UPDATE kyc_submissions 
           SET id_document_path = $1, 
               selfie_path = $2, 
               status = 'Pending', 
               rejection_reason = NULL,
               reviewed_by = NULL,
               reviewed_at = NULL,
               submitted_at = CURRENT_TIMESTAMP
           WHERE user_id = $3`,
          [idDocumentPath, selfiePath, userId]
        );
      } else {
        // Create new submission
        await query(
          `INSERT INTO kyc_submissions (user_id, id_document_path, selfie_path, status)
           VALUES ($1, $2, $3, 'Pending')`,
          [userId, idDocumentPath, selfiePath]
        );
      }

      await query('COMMIT');

      res.json({
        message: 'KYC documents submitted successfully. Waiting for admin approval.',
        idDocument: path.basename(idDocumentPath),
        selfie: path.basename(selfiePath)
      });
    } catch (error) {
      await query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('KYC submission error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      stack: error.stack,
      userId: req.user?.id
    });
    
    // Handle multer errors specifically
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ 
        error: 'File size too large. Maximum size is 20MB per file. Please reduce image quality or retake the photo.' 
      });
    }
    
    res.status(500).json({ 
      error: 'KYC submission failed',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Get KYC status
router.get('/status', authenticate, async (req, res) => {
  try {
    const result = await query(
      'SELECT kyc_verified FROM users WHERE id = $1',
      [req.user.id]
    );
    
    res.json({
      kyc_verified: result.rows[0].kyc_verified || false
    });
  } catch (error) {
    console.error('KYC status error:', error);
    res.status(500).json({ error: 'Failed to get KYC status' });
  }
});

// Admin: Approve KYC
router.post('/approve/:userId', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    const { userId } = req.params;
    const adminId = req.user.id;
    
    await query('BEGIN');

    try {
      // Update user KYC status
      await query(
        'UPDATE users SET kyc_verified = true WHERE id = $1',
        [userId]
      );

      // Update submission status
      await query(
        `UPDATE kyc_submissions 
         SET status = 'Approved', 
             reviewed_by = $1, 
             reviewed_at = CURRENT_TIMESTAMP
         WHERE user_id = $2 AND status = 'Pending'`,
        [adminId, userId]
      );

      await query('COMMIT');

      // Get user details for notification
      const userResult = await query('SELECT name, email, phone FROM users WHERE id = $1', [userId]);
      if (userResult.rows.length > 0) {
        const user = userResult.rows[0];
        const { sendNotifications } = require('../utils/notificationService');
        sendNotifications('kyc_approved', {
          email: user.email,
          phone: user.phone,
          name: user.name,
        }).catch(err => console.error('Notification error:', err));
      }
      
      res.json({
        message: 'KYC approved successfully',
        userId
      });
    } catch (error) {
      await query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('KYC approval error:', error);
    res.status(500).json({ error: 'KYC approval failed' });
  }
});

// Admin: Reject KYC
router.post('/reject/:userId', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;
    const adminId = req.user.id;
    
    await query('BEGIN');

    try {
      // Update user KYC status
      await query(
        'UPDATE users SET kyc_verified = false WHERE id = $1',
        [userId]
      );

      // Update submission status
      await query(
        `UPDATE kyc_submissions 
         SET status = 'Rejected', 
             rejection_reason = $1,
             reviewed_by = $2, 
             reviewed_at = CURRENT_TIMESTAMP
         WHERE user_id = $3 AND status = 'Pending'`,
        [reason || 'Documents do not meet requirements', adminId, userId]
      );

      await query('COMMIT');

      // Get user details for notification
      const userResult = await query('SELECT name, email, phone FROM users WHERE id = $1', [userId]);
      if (userResult.rows.length > 0) {
        const user = userResult.rows[0];
        const { sendNotifications } = require('../utils/notificationService');
        sendNotifications('kyc_rejected', {
          email: user.email,
          phone: user.phone,
          name: user.name,
          reason: reason || 'Documents do not meet requirements',
        }).catch(err => console.error('Notification error:', err));
      }
      
      res.json({
        message: 'KYC rejected',
        userId,
        reason: reason || 'Documents did not meet requirements'
      });
    } catch (error) {
      await query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('KYC rejection error:', error);
    res.status(500).json({ error: 'KYC rejection failed' });
  }
});

// Admin: Get pending KYC submissions
router.get('/pending', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    // Only show users who have actually submitted KYC documents
    const result = await query(
      `SELECT u.id, u.name, u.email, u.phone, u.role, 
              k.submitted_at, k.id_document_path, k.selfie_path
       FROM kyc_submissions k
       INNER JOIN users u ON k.user_id = u.id
       WHERE k.status = 'Pending' AND u.role != 'Admin'
       ORDER BY k.submitted_at DESC`
    );
    
    res.json({
      pending: result.rows
    });
  } catch (error) {
    console.error('Get pending KYC error:', error);
    res.status(500).json({ error: 'Failed to get pending KYC' });
  }
});

// Admin: Get KYC document (ID or Selfie)
router.get('/document/:userId/:type', authenticate, requireRole('Admin'), async (req, res) => {
  try {
    const { userId, type } = req.params;
    
    if (type !== 'id' && type !== 'selfie') {
      return res.status(400).json({ error: 'Invalid document type. Use "id" or "selfie"' });
    }

    // Get document path from submission
    const result = await query(
      `SELECT ${type === 'id' ? 'id_document_path' : 'selfie_path'} as document_path
       FROM kyc_submissions 
       WHERE user_id = $1`,
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'KYC submission not found' });
    }

    const documentPath = result.rows[0].document_path;
    
    if (!documentPath || !fs.existsSync(documentPath)) {
      return res.status(404).json({ error: 'Document file not found' });
    }

    // Send file
    res.sendFile(path.resolve(documentPath));
  } catch (error) {
    console.error('Get KYC document error:', error);
    res.status(500).json({ error: 'Failed to get document' });
  }
});

module.exports = router;
