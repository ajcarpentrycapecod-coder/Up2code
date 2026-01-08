const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const db = require('../database');
const nodemailer = require('nodemailer');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(file.originalname);
    cb(null, `cert-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only PDF and image files are allowed'));
    }
  }
});

// Create email transporter
const createTransporter = () => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    },
    connectionTimeout: 10000, // 10 seconds
    greetingTimeout: 10000, // 10 seconds
    socketTimeout: 10000, // 10 seconds
    pool: true, // Use connection pooling
    maxConnections: 1, // Limit concurrent connections
    maxMessages: 3, // Limit messages per connection
    rateDelta: 1000, // Time window for rate limiting
    rateLimit: 5 // Max messages per time window
  });
};

// Retry function for sending emails with exponential backoff
const sendEmailWithRetry = async (transporter, mailOptions, maxRetries = 3) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await transporter.sendMail(mailOptions);
      return { success: true, result };
    } catch (error) {
      const isTemporaryError = 
        error.code === 'EPROTOCOL' ||
        error.code === 'ECONNRESET' ||
        error.code === 'ETIMEDOUT' ||
        error.responseCode === 421 ||
        error.message?.includes('Server busy') ||
        error.message?.includes('try again later') ||
        error.message?.includes('temporarily unavailable');
      
      if (isTemporaryError && attempt < maxRetries) {
        // Exponential backoff: wait 2^attempt seconds (2s, 4s, 8s)
        const waitTime = Math.pow(2, attempt) * 1000;
        console.log(`Temporary Gmail error (attempt ${attempt}/${maxRetries}). Retrying in ${waitTime/1000}s...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        continue;
      }
      
      // If it's not a temporary error or we've exhausted retries, throw
      throw error;
    }
  }
};

// Generate unique token for upload link
const generateToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

// Create upload token for a subcontractor and certificate type - DISABLED FOR SECURITY
router.post('/create-token', (req, res) => {
  return res.status(403).json({ 
    error: 'Upload token creation has been disabled for security reasons. Subcontractors should email certificates directly to contact@ajhomebuilder.com' 
  });
});

// Get upload page (HTML form) - DISABLED FOR SECURITY
router.get('/:token', (req, res) => {
  // Upload links have been disabled for security reasons
  return res.status(403).send(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Upload Link Disabled</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            text-align: center;
            padding: 50px;
            background-color: #f5f5f5;
          }
          .container {
            background: white;
            max-width: 600px;
            margin: 0 auto;
            padding: 40px;
            border-radius: 8px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }
          h1 {
            color: #dc3545;
            margin-bottom: 20px;
          }
          p {
            color: #666;
            line-height: 1.6;
            margin-bottom: 15px;
          }
          .email {
            color: #003858;
            font-weight: bold;
            font-size: 1.1em;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>Upload Link Disabled</h1>
          <p>This upload link has been disabled for security reasons.</p>
          <p>To submit your certificate, please email it directly to:</p>
          <p class="email">contact@ajhomebuilder.com</p>
          <p>Please include your company name and certificate type in your email.</p>
          <p>Thank you for your understanding.</p>
        </div>
      </body>
    </html>
  `);
});

// Handle file upload via token - DISABLED FOR SECURITY
router.post('/:token', upload.single('certificate'), async (req, res) => {
  // Delete uploaded file if any
  if (req.file) {
    fs.unlinkSync(req.file.path);
  }
  
  // Upload functionality has been disabled for security reasons
  return res.status(403).json({ 
    error: 'Upload functionality has been disabled for security reasons. Please email your certificate to contact@ajhomebuilder.com' 
  });
});

module.exports = router;

