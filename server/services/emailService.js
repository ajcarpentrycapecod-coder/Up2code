const { Resend } = require('resend');
const fs = require('fs');
const path = require('path');

// Initialize Resend client
let resend = null;
const initResend = () => {
  if (!process.env.RESEND_API_KEY) {
    console.warn('⚠️  RESEND_API_KEY not configured');
    return null;
  }
  if (!resend) {
    resend = new Resend(process.env.RESEND_API_KEY);
    console.log('✅ Resend email service initialized');
  }
  return resend;
};

// Check if email is configured
const isEmailConfigured = () => {
  const hasKey = !!process.env.RESEND_API_KEY;
  
  if (!hasKey) {
    console.log('📧 Email configuration check:');
    console.log(`  RESEND_API_KEY: ${hasKey ? '✓ Set' : '✗ Missing'}`);
    console.log('  To enable email notifications, add RESEND_API_KEY to your .env file');
  }
  
  return hasKey;
};

// Get logo as base64 for emails
const getLogoBase64 = () => {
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
  
  // Fallback SVG logo
  return 'data:image/svg+xml;base64,' + Buffer.from(`
    <svg width="200" height="60" viewBox="0 0 200 60" xmlns="http://www.w3.org/2000/svg">
      <text x="0" y="45" font-family="serif" font-size="42" font-weight="bold" fill="white">AJ</text>
      <text x="60" y="45" font-family="serif" font-size="18" fill="white">Home Builders</text>
      <line x1="60" y1="48" x2="200" y2="48" stroke="white" stroke-width="1"/>
    </svg>
  `).toString('base64');
};

// Generate HTML email template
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
          <p style="font-size: 10px; color: #999; margin-top: 10px;">
            This email was sent from an automated system. Please reply to contact@ajhomebuilder.com for assistance.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
};

// Send email using Resend
const sendEmail = async ({ to, subject, text, html }) => {
  const client = initResend();
  
  if (!client) {
    console.log(`📧 Email not configured. Would send to ${to}: ${subject}`);
    return { success: false, reason: 'Email not configured' };
  }

  try {
    const { data, error } = await client.emails.send({
      from: 'AJ Home Builders <notifications@ajhomebuilder.com>',
      to: [to],
      subject: subject,
      text: text,
      html: html
    });

    if (error) {
      console.error('❌ Resend error:', error);
      return { success: false, error: error.message };
    }

    console.log(`✅ Email sent to ${to}: ${subject}`);
    return { success: true, messageId: data.id };
  } catch (error) {
    console.error('❌ Error sending email:', error);
    return { success: false, error: error.message };
  }
};

// Send email with retry (for compatibility with existing code)
const sendEmailWithRetry = async (mailOptions, maxRetries = 3) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const result = await sendEmail({
        to: mailOptions.to,
        subject: mailOptions.subject,
        text: mailOptions.text,
        html: mailOptions.html
      });
      
      if (result.success) {
        return { success: true, result };
      }
      
      if (attempt < maxRetries) {
        const waitTime = Math.pow(2, attempt) * 1000;
        console.log(`⏳ Retry attempt ${attempt}/${maxRetries}. Waiting ${waitTime/1000}s...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
        continue;
      }
      
      throw new Error(result.error || 'Unknown error');
    } catch (error) {
      if (attempt === maxRetries) {
        throw error;
      }
    }
  }
};

module.exports = {
  sendEmail,
  sendEmailWithRetry,
  generateEmailHTML,
  isEmailConfigured,
  getLogoBase64
};


