const cron = require('node-cron');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const db = require('../database');

// Configure email transporter
const createTransporter = () => {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: process.env.SMTP_PORT || 587,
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

// Calculate days difference between two dates
const getDaysDifference = (date1, date2) => {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  d1.setHours(0, 0, 0, 0);
  d2.setHours(0, 0, 0, 0);
  const diffTime = d2 - d1;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

// Format date for display
const formatDate = (dateString) => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
};

// Generate upload token and link for a subcontractor and certificate type (DISABLED)
const generateUploadLink = async (subcontractorId, certificateType, baseUrl) => {
  // Upload links have been disabled for security reasons
  // This function is kept for compatibility but returns null
  return null;
};

// Get logo as base64 for emails
const getLogoBase64 = () => {
  // Try to find the white logo file (for dark backgrounds in emails)
  const logoPaths = [
    path.join(__dirname, '../../client/public/logo-white.png'),
    path.join(__dirname, '../../client/public/logo-white.jpg'),
    path.join(__dirname, '../../client/public/logo-white.jpeg'),
    path.join(__dirname, '../../client/public/logo-white.svg')
  ];
  
  for (const logoPath of logoPaths) {
    if (fs.existsSync(logoPath)) {
      const logoBuffer = fs.readFileSync(logoPath);
      const ext = path.extname(logoPath).toLowerCase();
      let mimeType = 'image/png';
      if (ext === '.jpg' || ext === '.jpeg') mimeType = 'image/jpeg';
      else if (ext === '.svg') mimeType = 'image/svg+xml';
      return `data:${mimeType};base64,${logoBuffer.toString('base64')}`;
    }
  }
  
  // Fallback to SVG if no file found
  return 'data:image/svg+xml;base64,' + Buffer.from(`
    <svg width="200" height="60" viewBox="0 0 200 60" xmlns="http://www.w3.org/2000/svg">
      <text x="0" y="45" font-family="serif" font-size="42" font-weight="bold" fill="white">AJ</text>
      <text x="60" y="45" font-family="serif" font-size="18" fill="white">Home Builders</text>
      <line x1="60" y1="48" x2="200" y2="48" stroke="white" stroke-width="1"/>
    </svg>
  `).toString('base64');
};

// Generate HTML email template with logo
const generateEmailHTML = (companyName, certificateType, expiryDate, daysDiff, textMessage) => {
  const logoBase64 = getLogoBase64();
  
  const isUrgent = daysDiff <= 0 || daysDiff === 1;
  const bgColor = isUrgent ? '#fff5f5' : '#f8f9fa';
  const borderColor = isUrgent ? '#dc3545' : '#003858';
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: #003858; padding: 30px 20px; text-align: center; }
        .logo { max-width: 200px; height: auto; }
        .content { padding: 30px 20px; background: ${bgColor}; }
        .message { background: white; padding: 25px; border-left: 4px solid ${borderColor}; border-radius: 4px; margin: 20px 0; }
        .button { display: inline-block; background: #003858; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: 600; }
        .button:hover { background: #004d73; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <img src="${logoBase64}" alt="AJ Home Builders" class="logo" />
        </div>
        <div class="content">
          <div class="message">
            ${textMessage.split('\n').map(line => line.trim() ? `<p>${line}</p>` : '').join('')}
          </div>
        </div>
        <div class="footer">
          <p>AJ Home Builders<br>Certificate Management System</p>
        </div>
      </div>
    </body>
    </html>
  `;
};

// Generate email content based on days until/after expiration
const generateEmailContent = async (companyName, certificateType, expiryDate, daysDiff) => {
  const formattedDate = formatDate(expiryDate);
  let subject = '';
  let message = '';

  if (daysDiff > 14) {
    // More than 2 weeks away - don't send
    return null;
  } else if (daysDiff === 14) {
    // 2 weeks before expiration
    subject = `Reminder: ${certificateType} Certificate Expiring in 14 Days - ${companyName}`;
    message = `Dear ${companyName},

This is a reminder that your ${certificateType} certificate will expire in 14 days (on ${formattedDate}).

Please ensure you send your renewed certificate to contact@ajhomebuilder.com before the expiration date to maintain compliance.

Thank you.

AJ Home Builders`;
  } else if (daysDiff === 7) {
    // 1 week before expiration
    subject = `Reminder: ${certificateType} Certificate Expiring in 7 Days - ${companyName}`;
    message = `Dear ${companyName},

This is an important reminder that your ${certificateType} certificate will expire in 7 days (on ${formattedDate}).

Please send your renewed certificate to contact@ajhomebuilder.com as soon as possible to avoid any compliance issues.

Thank you.

AJ Home Builders`;
  } else if (daysDiff === 1) {
    // 1 day before expiration
    subject = `URGENT: ${certificateType} Certificate Expiring Tomorrow - ${companyName}`;
    message = `Dear ${companyName},

URGENT: Your ${certificateType} certificate will expire TOMORROW (on ${formattedDate}).

Please send your renewed certificate to contact@ajhomebuilder.com immediately to avoid expiration and maintain compliance.

Thank you.

AJ Home Builders`;
  } else if (daysDiff === 0) {
    // Day of expiration
    subject = `URGENT: ${certificateType} Certificate Expires Today - ${companyName}`;
    message = `Dear ${companyName},

URGENT: Your ${certificateType} certificate expires TODAY (${formattedDate}).

Please send your renewed certificate to contact@ajhomebuilder.com immediately to maintain compliance.

Thank you.

AJ Home Builders`;
  } else if (daysDiff === -2) {
    // 2 days after expiration
    subject = `URGENT: ${certificateType} Certificate Expired 2 Days Ago - ${companyName}`;
    message = `Dear ${companyName},

URGENT: Your ${certificateType} certificate expired 2 days ago (on ${formattedDate}).

Your certificate is now expired and you are out of compliance. Please send your renewed certificate to contact@ajhomebuilder.com immediately.

Thank you.

AJ Home Builders`;
  } else if (daysDiff < 0) {
    // Every day after expiration (or missing certificate with date 2000-01-01)
    const daysOverdue = Math.abs(daysDiff);
    // Check if this is a missing certificate (very old date)
    if (daysDiff < -1000) {
      subject = `URGENT: ${certificateType} Certificate Missing - ${companyName}`;
      message = `Dear ${companyName},

URGENT: Your ${certificateType} certificate is missing.

You are out of compliance. Please send your certificate to contact@ajhomebuilder.com immediately to restore your compliance status.

Thank you.

AJ Home Builders`;
    } else {
      subject = `URGENT: ${certificateType} Certificate Expired ${daysOverdue} Day${daysOverdue > 1 ? 's' : ''} Ago - ${companyName}`;
      message = `Dear ${companyName},

URGENT: Your ${certificateType} certificate expired ${daysOverdue} day${daysOverdue > 1 ? 's' : ''} ago (on ${formattedDate}).

Your certificate is now expired and you are out of compliance. Please send your renewed certificate to contact@ajhomebuilder.com immediately to restore your compliance status.

Thank you.

AJ Home Builders`;
    }
  } else {
    // Between 2-13 days before expiration (excluding 7 and 14) - don't send (only send at specific milestones)
    return null;
  }

  const html = generateEmailHTML(companyName, certificateType, expiryDate, daysDiff, message);
  return { subject, message, html };
};

// Check and send notifications for a single certificate type
const checkAndSendNotification = async (subcontractor, certificateType, expiryDate, today, baseUrl) => {
  if (!expiryDate) return null;

  const daysDiff = getDaysDifference(today, expiryDate);
  
  // Only send at specific milestones: 14 days, 7 days, 1 day, 0 days, -2 days, or any day after expiration
  if (daysDiff > 14 || (daysDiff > 0 && daysDiff !== 14 && daysDiff !== 7 && daysDiff !== 1 && daysDiff !== 0)) {
    return null;
  }

  // Upload links removed for security - subcontractors should contact directly
  const emailContent = await generateEmailContent(
    subcontractor.company_name,
    certificateType,
    expiryDate,
    daysDiff
  );

  if (!emailContent) return null;

  const transporter = createTransporter();
  if (!transporter) {
    console.log(`Email not configured. Would send to ${subcontractor.email}: ${emailContent.subject}`);
    return { sent: false, reason: 'Email not configured' };
  }

  try {
    await sendEmailWithRetry(transporter, {
      from: `"AJ Home Builders" <${process.env.SMTP_USER}>`,
      to: subcontractor.email,
      subject: emailContent.subject,
      text: emailContent.message,
      html: emailContent.html
    });
    console.log(`Email sent to ${subcontractor.email} for ${certificateType} (${daysDiff} days)`);
    return { sent: true, company: subcontractor.company_name, certificateType, daysDiff };
  } catch (error) {
    console.error(`Error sending email to ${subcontractor.email} for ${certificateType}:`, error);
    console.error('Full error details:', JSON.stringify(error, null, 2));
    return { sent: false, error: error.message, fullError: error };
  }
};

// Check if email is configured
const isEmailConfigured = () => {
  const hasUser = !!process.env.SMTP_USER;
  const hasPass = !!process.env.SMTP_PASS;
  
  if (!hasUser || !hasPass) {
    console.log('Email configuration check:');
    console.log(`  SMTP_USER: ${hasUser ? '✓ Set' : '✗ Missing'}`);
    console.log(`  SMTP_PASS: ${hasPass ? '✓ Set' : '✗ Missing'}`);
    console.log(`  SMTP_HOST: ${process.env.SMTP_HOST || 'Using default (smtp.gmail.com)'}`);
    console.log(`  SMTP_PORT: ${process.env.SMTP_PORT || 'Using default (587)'}`);
  }
  
  return hasUser && hasPass;
};

// Send summary email to contact@ajhomebuilder.com
const sendSummaryEmail = async (notifications) => {
  if (!notifications || notifications.length === 0) {
    return;
  }

  const transporter = createTransporter();
  if (!transporter) {
    console.log('Email not configured. Would send summary email.');
    return;
  }

  let summaryText = 'Daily Certificate Notification Summary\n\n';
  summaryText += `Today we sent notification reminders to the following subcontractors:\n\n`;

  notifications.forEach((notif) => {
    let daysText = '';
    if (notif.daysDiff === -999) {
      daysText = 'certificate is missing';
    } else if (notif.daysDiff > 0) {
      daysText = `expires in ${notif.daysDiff} day${notif.daysDiff > 1 ? 's' : ''}`;
    } else if (notif.daysDiff === 0) {
      daysText = 'expires today';
    } else {
      daysText = `expired ${Math.abs(notif.daysDiff)} day${Math.abs(notif.daysDiff) > 1 ? 's' : ''} ago`;
    }
    
    // Format: "Justin carpentry, his liability insurance expires in 21 days."
    const certificateName = notif.certificateType === 'Workers Comp' ? 'workers comp insurance' : 'liability insurance';
    const pronoun = notif.daysDiff === -999 ? 'their' : 'his';
    summaryText += `${notif.company}, ${pronoun} ${certificateName} ${daysText}.\n`;
  });

  summaryText += '\n\nThis is an automated summary from the Certificate Management System.';

  // Generate HTML version with logo
  const logoBase64 = getLogoBase64();
  
  const htmlSummary = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: #003858; padding: 30px 20px; text-align: center; }
        .logo { max-width: 200px; height: auto; }
        .content { padding: 30px 20px; background: #f8f9fa; }
        .summary { background: white; padding: 25px; border-left: 4px solid #003858; border-radius: 4px; margin: 20px 0; }
        .summary-item { padding: 8px 0; border-bottom: 1px solid #e9ecef; }
        .summary-item:last-child { border-bottom: none; }
        .footer { background: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <img src="${logoBase64}" alt="AJ Home Builders" class="logo" />
        </div>
        <div class="content">
          <div class="summary">
            <h2 style="color: #003858; margin-top: 0;">Daily Certificate Notification Summary</h2>
            <p>Today we sent notification reminders to the following subcontractors:</p>
            ${notifications.map(notif => {
              let daysText = '';
              if (notif.daysDiff === -999) {
                daysText = 'certificate is missing';
              } else if (notif.daysDiff > 0) {
                daysText = `expires in ${notif.daysDiff} day${notif.daysDiff > 1 ? 's' : ''}`;
              } else if (notif.daysDiff === 0) {
                daysText = 'expires today';
              } else {
                daysText = `expired ${Math.abs(notif.daysDiff)} day${Math.abs(notif.daysDiff) > 1 ? 's' : ''} ago`;
              }
              const certificateName = notif.certificateType === 'Workers Comp' ? 'workers comp insurance' : 'liability insurance';
              const pronoun = notif.daysDiff === -999 ? 'their' : 'his';
              return `<div class="summary-item">${notif.company}, ${pronoun} ${certificateName} ${daysText}.</div>`;
            }).join('')}
            <p style="margin-top: 20px; color: #666; font-size: 12px;">This is an automated summary from the Certificate Management System.</p>
          </div>
        </div>
        <div class="footer">
          <p>AJ Home Builders<br>Certificate Management System</p>
        </div>
      </div>
    </body>
    </html>
  `;

  try {
    await sendEmailWithRetry(transporter, {
      from: `"AJ Home Builders" <${process.env.SMTP_USER}>`,
      to: 'contact@ajhomebuilder.com',
      subject: `Daily Certificate Notification Summary - ${new Date().toLocaleDateString()}`,
      text: summaryText,
      html: htmlSummary
    });
    console.log('Summary email sent to contact@ajhomebuilder.com');
  } catch (error) {
    console.error('Error sending summary email:', error);
  }
};

// Main function to check all certificates and send notifications
const checkAndSendNotifications = async (baseUrl = 'http://localhost:3000') => {
  try {
    console.log('Running daily certificate expiration check...');
    
    // Check if email is configured first
    if (!isEmailConfigured()) {
      console.warn('Email not configured. Set SMTP_USER and SMTP_PASS in .env file.');
      return {
        emailConfigured: false,
        message: 'Email not configured. Please set SMTP_USER and SMTP_PASS in your .env file.',
        count: 0,
        results: []
      };
    }
    
    console.log('Email configuration loaded:');
    console.log(`  Host: ${process.env.SMTP_HOST || 'default'}`);
    console.log(`  Port: ${process.env.SMTP_PORT || 'default'}`);
    console.log(`  User: ${process.env.SMTP_USER ? 'Set' : 'Missing'}`);
    console.log(`  Pass: ${process.env.SMTP_PASS ? 'Set' : 'Missing'}`);
    
    const supabase = db.getDb();
    const today = new Date().toISOString().split('T')[0];

    // Fetch all subcontractors
    const { data: subcontractors, error: subError } = await supabase
      .from('subcontractors')
      .select('*');

    if (subError) {
      console.error('Error fetching subcontractors for notification check:', subError);
      throw subError;
    }

    // Fetch all certificates
    const { data: certificates, error: certError } = await supabase
      .from('certificates')
      .select('*')
      .order('uploaded_at', { ascending: false });

    if (certError) {
      console.error('Error fetching certificates for notification check:', certError);
      throw certError;
    }

    // Group by subcontractor and find best (most recent valid) expiry dates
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

      const results = [];
      
      for (const sub of Object.values(subcontractorCerts)) {
        // Use the same aggregation logic as the expiring endpoint - find best (most recent valid) dates
        let bestWorkersComp = null;
        let bestLiability = null;
        let bestWorkersCompValid = false;
        let bestLiabilityValid = false;

        if (sub.certificates.length > 0) {
          sub.certificates.forEach(cert => {
            // For Workers Comp: find the most recent valid date, or most recent if all expired
            if (cert.workers_comp_expiry) {
              const isValid = cert.workers_comp_expiry >= today;
              if (!bestWorkersComp) {
                bestWorkersComp = cert.workers_comp_expiry;
                bestWorkersCompValid = isValid;
              } else {
                // Prefer valid dates over expired ones
                if (isValid && !bestWorkersCompValid) {
                  bestWorkersComp = cert.workers_comp_expiry;
                  bestWorkersCompValid = true;
                } else if (isValid === bestWorkersCompValid) {
                  // If both valid or both expired, prefer most recent
                  if (cert.workers_comp_expiry > bestWorkersComp) {
                    bestWorkersComp = cert.workers_comp_expiry;
                  }
                }
              }
            }

            // For Liability: find the most recent valid date, or most recent if all expired
            if (cert.liability_expiry) {
              const isValid = cert.liability_expiry >= today;
              if (!bestLiability) {
                bestLiability = cert.liability_expiry;
                bestLiabilityValid = isValid;
              } else {
                // Prefer valid dates over expired ones
                if (isValid && !bestLiabilityValid) {
                  bestLiability = cert.liability_expiry;
                  bestLiabilityValid = true;
                } else if (isValid === bestLiabilityValid) {
                  // If both valid or both expired, prefer most recent
                  if (cert.liability_expiry > bestLiability) {
                    bestLiability = cert.liability_expiry;
                  }
                }
              }
            }
          });
        }

        // Check if at least ONE certificate type is missing, expired, or expiring
        const workersCompMissing = !bestWorkersComp;
        const liabilityMissing = !bestLiability;
        const workersCompExpired = bestWorkersComp && bestWorkersComp < today;
        const liabilityExpired = bestLiability && bestLiability < today;
        const twoWeeksDate = new Date();
        twoWeeksDate.setDate(twoWeeksDate.getDate() + 14);
        const twoWeeksDateStr = twoWeeksDate.toISOString().split('T')[0];
        const workersCompExpiring = bestWorkersComp && bestWorkersComp <= twoWeeksDateStr && bestWorkersComp >= today;
        const liabilityExpiring = bestLiability && bestLiability <= twoWeeksDateStr && bestLiability >= today;

        // Only send notifications if there's a pending issue
        if (!workersCompMissing && !liabilityMissing && !workersCompExpired && !liabilityExpired && !workersCompExpiring && !liabilityExpiring) {
          continue; // Skip - no pending issues
        }

        // Send Workers Comp notification if missing, expired, or expiring
        if (workersCompMissing || workersCompExpired || workersCompExpiring) {
          // For missing, use a date far in the past to trigger "expired" notification
          const notificationDate = bestWorkersComp || '2000-01-01';
          const result = await checkAndSendNotification(
            sub,
            'Workers Comp',
            notificationDate,
            today,
            baseUrl
          );
          if (result && result.sent) {
            // Add to summary list
            const daysDiff = workersCompMissing ? -999 : (result.daysDiff !== undefined ? result.daysDiff : getDaysDifference(today, notificationDate));
            results.push({
              company: sub.company_name,
              certificateType: 'Workers Comp',
              daysDiff: daysDiff
            });
          }
        }

        // Send Liability notification if missing, expired, or expiring
        if (liabilityMissing || liabilityExpired || liabilityExpiring) {
          // For missing, use a date far in the past to trigger "expired" notification
          const notificationDate = bestLiability || '2000-01-01';
          const result = await checkAndSendNotification(
            sub,
            'General Liability',
            notificationDate,
            today,
            baseUrl
          );
          if (result && result.sent) {
            // Add to summary list
            const daysDiff = liabilityMissing ? -999 : (result.daysDiff !== undefined ? result.daysDiff : getDaysDifference(today, notificationDate));
            results.push({
              company: sub.company_name,
              certificateType: 'General Liability',
              daysDiff: daysDiff
            });
          }
        }
      }

    // Send summary email to contact@ajhomebuilder.com
    if (results.length > 0) {
      await sendSummaryEmail(results);
    }

    console.log(`Notification check completed. Sent ${results.length} notification(s).`);
    return {
      emailConfigured: true,
      count: results.length,
      results: results
    };
  } catch (error) {
    console.error('Error in checkAndSendNotifications:', error);
    throw error;
  }
};

// Start the scheduled task (runs daily at 9:00 AM)
const startNotificationScheduler = () => {
  // Get base URL from environment or use default
  const baseUrl = process.env.BASE_URL || 'http://localhost:3000';
  
  // Run daily at 9:00 AM
  cron.schedule('0 9 * * *', () => {
    checkAndSendNotifications(baseUrl);
  }, {
    scheduled: true,
    timezone: "America/New_York"
  });

  // Also run immediately on startup for testing (comment out in production if desired)
  // checkAndSendNotifications(baseUrl);

  console.log('Certificate expiration notification scheduler started. Will run daily at 9:00 AM.');
  console.log(`Using base URL: ${baseUrl}`);
};

module.exports = {
  startNotificationScheduler,
  checkAndSendNotifications,
  isEmailConfigured
};

