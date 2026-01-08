const express = require('express');
const router = express.Router();
const nodemailer = require('nodemailer');
const path = require('path');
const db = require('../database');

// Ensure .env is loaded (in case routes are loaded before main index.js)
const envPath = path.join(__dirname, '..', '.env');
const fs = require('fs');
if (fs.existsSync(envPath)) {
  console.log('Loading .env from:', envPath);
  require('dotenv').config({ path: envPath });
} else {
  console.error('ERROR: .env file not found at:', envPath);
  // Try alternative path
  const altPath = path.join(__dirname, '.env');
  if (fs.existsSync(altPath)) {
    console.log('Found .env at alternative path:', altPath);
    require('dotenv').config({ path: altPath });
  }
}

// Configure email transporter
// Note: You'll need to configure this with your email service credentials
const createTransporter = () => {
  // For development, you can use a service like Gmail, SendGrid, or Mailtrap
  // Update these settings in your .env file
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.error('SMTP credentials not configured');
    return null;
  }
  
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT) || 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    },
    tls: {
      ciphers: 'SSLv3',
      rejectUnauthorized: false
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

// Send notification email to subcontractor
router.post('/send-notification', async (req, res) => {
  try {
    const { subcontractor_id, certificate_type, expiry_date } = req.body;

    if (!subcontractor_id || !certificate_type || !expiry_date) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const supabase = db.getDb();
    
    // Get subcontractor details
    const { data: subcontractor, error } = await supabase
      .from('subcontractors')
      .select('company_name, email')
      .eq('id', subcontractor_id)
      .single();

    if (error || !subcontractor) {
      return res.status(404).json({ error: 'Subcontractor not found' });
    }

    // Check if email is configured
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('Email not configured. Would send email to:', subcontractor.email);
      return res.json({
        message: 'Email notification would be sent (email not configured)',
        recipient: subcontractor.email,
        certificate_type,
        expiry_date
      });
    }

    try {
      const transporter = createTransporter();
      
      const isExpired = new Date(expiry_date) < new Date();
      const subject = isExpired 
        ? `URGENT: ${certificate_type} Certificate Expired - ${subcontractor.company_name}`
        : `Reminder: ${certificate_type} Certificate Expiring Soon - ${subcontractor.company_name}`;

      const message = isExpired
        ? `Dear ${subcontractor.company_name},\n\nYour ${certificate_type} certificate has EXPIRED on ${expiry_date}. Please upload a new certificate immediately.\n\nThank you.\n\nAJ Home Builders`
        : `Dear ${subcontractor.company_name},\n\nThis is a reminder that your ${certificate_type} certificate will expire on ${expiry_date}. Please ensure you upload a renewed certificate before the expiration date.\n\nThank you.\n\nAJ Home Builders`;

      const mailOptions = {
        from: `"AJ Home Builders" <${process.env.SMTP_USER}>`,
        to: subcontractor.email,
        subject: subject,
        text: message
      };

      await sendEmailWithRetry(transporter, mailOptions);
      
      res.json({
        message: 'Email notification sent successfully',
        recipient: subcontractor.email
      });
    } catch (error) {
      console.error('Error sending email:', error);
      res.status(500).json({ error: 'Failed to send email notification' });
    }
  } catch (error) {
    console.error('Error in send-notification:', error);
    res.status(500).json({ error: 'Failed to send email notification' });
  }
});

// Send notifications to all expiring/expired subcontractors
router.post('/send-bulk-notifications', async (req, res) => {
  try {
    const supabase = db.getDb();
    const today = new Date().toISOString().split('T')[0];
    const twoWeeksFromNow = new Date();
    twoWeeksFromNow.setDate(twoWeeksFromNow.getDate() + 14);
    const twoWeeksDate = twoWeeksFromNow.toISOString().split('T')[0];

    // Fetch all subcontractors
    const { data: subcontractors, error: subError } = await supabase
      .from('subcontractors')
      .select('*');

    if (subError) {
      console.error('Error fetching subcontractors:', subError);
      return res.status(500).json({ error: 'Failed to fetch expiring subcontractors' });
    }

    // Fetch all certificates
    const { data: certificates, error: certError } = await supabase
      .from('certificates')
      .select('*')
      .order('uploaded_at', { ascending: false });

    if (certError) {
      console.error('Error fetching certificates:', certError);
      return res.status(500).json({ error: 'Failed to fetch expiring subcontractors' });
    }

    // Group by subcontractor and filter to only those where ALL certificates are expired/expiring
    const subcontractorCerts = {};
    subcontractors.forEach(sub => {
      subcontractorCerts[sub.id] = {
        id: sub.id,
        company_name: sub.company_name,
        email: sub.email,
        certificates: []
      };
    });

    certificates.forEach(cert => {
      if (subcontractorCerts[cert.subcontractor_id]) {
        subcontractorCerts[cert.subcontractor_id].certificates.push({
          workers_comp_expiry: cert.workers_comp_expiry,
          liability_expiry: cert.liability_expiry
        });
      }
    });

    // Filter to only subcontractors where ALL certificates are expired/expiring
    const expiringSubs = Object.values(subcontractorCerts).filter(sub => {
      if (sub.certificates.length === 0) return false;
      
      // Check if ALL certificates are expired or expiring
      return sub.certificates.every(cert => {
        const workersCompValid = !cert.workers_comp_expiry || cert.workers_comp_expiry > twoWeeksDate;
        const liabilityValid = !cert.liability_expiry || cert.liability_expiry > twoWeeksDate;
        return !(workersCompValid && liabilityValid);
      });
    });

    const results = [];
    
    // Check if email is configured
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return res.json({
        message: 'Email not configured. Notifications would be sent to:',
        count: expiringSubs.length,
        recipients: expiringSubs.map(sub => ({
          company: sub.company_name,
          email: sub.email,
          certificate_count: sub.certificates.length
        }))
      });
    }

    try {
      const transporter = createTransporter();

      for (const sub of expiringSubs) {
        // Find earliest expiring dates across all certificates
        let earliestWorkersComp = null;
        let earliestLiability = null;
        
        sub.certificates.forEach(cert => {
          if (cert.workers_comp_expiry && (!earliestWorkersComp || cert.workers_comp_expiry < earliestWorkersComp)) {
            earliestWorkersComp = cert.workers_comp_expiry;
          }
          if (cert.liability_expiry && (!earliestLiability || cert.liability_expiry < earliestLiability)) {
            earliestLiability = cert.liability_expiry;
          }
        });

        const notifications = [];
        
        // Check Workers Comp
        if (earliestWorkersComp && earliestWorkersComp <= twoWeeksDate) {
          const isExpired = earliestWorkersComp < today;
          const subject = isExpired
            ? `URGENT: Workers Comp Certificate Expired - ${sub.company_name}`
            : `Reminder: Workers Comp Certificate Expiring Soon - ${sub.company_name}`;

          const message = isExpired
            ? `Dear ${sub.company_name},\n\nYour Workers Comp certificate has EXPIRED on ${earliestWorkersComp}. Please upload a new certificate immediately.\n\nThank you.\n\nAJ Home Builders`
            : `Dear ${sub.company_name},\n\nThis is a reminder that your Workers Comp certificate will expire on ${earliestWorkersComp}. Please ensure you upload a renewed certificate before the expiration date.\n\nThank you.\n\nAJ Home Builders`;

          try {
            await sendEmailWithRetry(transporter, {
              from: `"AJ Home Builders" <${process.env.SMTP_USER}>`,
              to: sub.email,
              subject: subject,
              text: message
            });
            notifications.push('Workers Comp');
          } catch (error) {
            console.error(`Error sending email to ${sub.email} for Workers Comp:`, error);
          }
        }

        // Check Liability
        if (earliestLiability && earliestLiability <= twoWeeksDate) {
          const isExpired = earliestLiability < today;
          const subject = isExpired
            ? `URGENT: Liability Certificate Expired - ${sub.company_name}`
            : `Reminder: Liability Certificate Expiring Soon - ${sub.company_name}`;

          const message = isExpired
            ? `Dear ${sub.company_name},\n\nYour Liability certificate has EXPIRED on ${earliestLiability}. Please upload a new certificate immediately.\n\nThank you.\n\nAJ Home Builders`
            : `Dear ${sub.company_name},\n\nThis is a reminder that your Liability certificate will expire on ${earliestLiability}. Please ensure you upload a renewed certificate before the expiration date.\n\nThank you.\n\nAJ Home Builders`;

          try {
            await sendEmailWithRetry(transporter, {
              from: `"AJ Home Builders" <${process.env.SMTP_USER}>`,
              to: sub.email,
              subject: subject,
              text: message
            });
            notifications.push('Liability');
          } catch (error) {
            console.error(`Error sending email to ${sub.email} for Liability:`, error);
          }
        }

        results.push({
          company: sub.company_name,
          email: sub.email,
          notifications_sent: notifications
        });
      }

      res.json({
        message: 'Bulk notifications sent',
        count: results.length,
        results
      });
    } catch (error) {
      console.error('Error sending bulk notifications:', error);
      res.status(500).json({ error: 'Failed to send bulk notifications' });
    }
  } catch (error) {
    console.error('Error in send-bulk-notifications:', error);
    res.status(500).json({ error: 'Failed to send bulk notifications' });
  }
});

// Test email connection
router.post('/test-email', async (req, res) => {
  try {
    // Debug: Log environment variables
    console.log('Test email - Environment check:');
    console.log('  SMTP_USER:', process.env.SMTP_USER ? 'SET' : 'NOT SET');
    console.log('  SMTP_PASS:', process.env.SMTP_PASS ? 'SET' : 'NOT SET');
    console.log('  SMTP_HOST:', process.env.SMTP_HOST || 'not set');
    console.log('  SMTP_PORT:', process.env.SMTP_PORT || 'not set');
    
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
      return res.status(400).json({ 
        error: 'Email not configured',
        message: 'SMTP_USER and SMTP_PASS must be set in .env file',
        debug: {
          SMTP_USER: process.env.SMTP_USER ? 'set' : 'not set',
          SMTP_PASS: process.env.SMTP_PASS ? 'set' : 'not set',
          SMTP_HOST: process.env.SMTP_HOST || 'not set',
          SMTP_PORT: process.env.SMTP_PORT || 'not set'
        }
      });
    }

    const transporter = createTransporter();
    if (!transporter) {
      return res.status(500).json({ error: 'Failed to create email transporter' });
    }

    // Try to verify the connection
    await transporter.verify();
    
    // Try sending a test email to yourself
    const testEmail = {
      from: `"AJ Home Builders" <${process.env.SMTP_USER}>`,
      to: process.env.SMTP_USER, // Send to yourself
      subject: 'Test Email from Certificate System',
      text: 'This is a test email from the AJ Home Builders certificate management system. If you receive this, email is working correctly!'
    };

    const result = await sendEmailWithRetry(transporter, testEmail);
    
    res.json({ 
      success: true,
      message: 'Test email sent successfully!',
      messageId: result.result?.messageId,
      config: {
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        user: process.env.SMTP_USER
      }
    });
  } catch (error) {
    console.error('Test email error:', error);
    res.status(500).json({ 
      error: 'Failed to send test email',
      message: error.message,
      code: error.code,
      response: error.response,
      responseCode: error.responseCode
    });
  }
});

// Manual trigger for notification check (for testing)
router.post('/trigger-notifications', async (req, res) => {
  try {
    const notificationService = require('../services/notificationService');
    // Get base URL from request or environment
    const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
    const response = await notificationService.checkAndSendNotifications(baseUrl);
    
    if (!response.emailConfigured) {
      return res.status(400).json({ 
        error: 'Email not configured',
        message: response.message,
        emailConfigured: false,
        count: 0,
        results: []
      });
    }
    
    // Check if there were any email sending errors
    const errors = [];
    if (response.results) {
      response.results.forEach(result => {
        if (result.error) {
          errors.push(`${result.company}: ${result.error}`);
        }
      });
    }
    
    res.json({ 
      message: errors.length > 0 ? `Notification check completed with ${errors.length} error(s).` : 'Notification check completed successfully.',
      emailConfigured: true,
      count: response.count || 0,
      results: response.results || [],
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    console.error('Error triggering notifications:', error);
    res.status(500).json({ error: 'Failed to trigger notifications', message: error.message });
  }
});

module.exports = router;

