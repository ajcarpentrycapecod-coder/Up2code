const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
// Load .env file from server directory
const envPath = path.join(__dirname, '.env');
require('dotenv').config({ path: envPath });

// Debug: Log if .env file exists and what's loaded
if (fs.existsSync(envPath)) {
  console.log('✓ .env file found at:', envPath);
  console.log('  SMTP_HOST:', process.env.SMTP_HOST || 'not set');
  console.log('  SMTP_PORT:', process.env.SMTP_PORT || 'not set');
  console.log('  SMTP_USER:', process.env.SMTP_USER ? 'set' : 'not set');
  console.log('  SMTP_PASS:', process.env.SMTP_PASS ? 'set' : 'not set');
  console.log('  GEMINI_API_KEY:', process.env.GEMINI_API_KEY ? 'set' : 'not set (date extraction disabled)');
} else {
  console.warn('⚠ .env file NOT found at:', envPath);
}

const db = require('./database');
const subcontractorRoutes = require('./routes/subcontractors');
const certificateRoutes = require('./routes/certificates');
const emailRoutes = require('./routes/email');
const uploadRoutes = require('./routes/upload');
const settingsRoutes = require('./routes/settings');
const notificationService = require('./services/notificationService');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5000',
  process.env.FRONTEND_URL,
  // Add your Vercel deployment URL here when deployed
].filter(Boolean);

app.use(cors({
  origin: function(origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    if (allowedOrigins.indexOf(origin) !== -1 || origin.includes('.vercel.app')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Initialize database immediately (for serverless, this runs on cold start)
db.init().catch(err => {
  console.error('Database initialization error:', err);
});

// Routes
app.use('/api/subcontractors', subcontractorRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/email', emailRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/upload', uploadRoutes); // Public upload route

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Export for Vercel serverless or start local server
if (!process.env.VERCEL && !module.parent) {
  // For local development - start server
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    // Start the notification scheduler
    notificationService.startNotificationScheduler();
  });
}

// Export the Express app
module.exports = app;

