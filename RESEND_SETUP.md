# 🚀 Resend Email Setup Guide

Your backend has been upgraded to use **Resend** for email notifications! 

This is WAY better than Gmail SMTP - no password hassles, better deliverability, and super simple setup.

---

## ✅ What Was Changed:

1. ✅ Installed `resend` npm package
2. ✅ Created new `emailService.js` with Resend integration
3. ✅ Updated `notificationService.js` to use Resend
4. ✅ Backup of old Gmail version saved as `notificationService-old-gmail.js`

---

## 📋 Setup Steps:

### Step 1: Sign Up for Resend (FREE)

I've already opened **https://resend.com/signup** for you in your browser.

1. Sign up with email/password OR use Google/GitHub login
2. Verify your email

### Step 2: Create API Key

1. After logging in, go to **API Keys** section (https://resend.com/api-keys)
2. Click **"Create API Key"**
3. Give it a name like "AJ Home Builders Production"
4. Copy the API key (it starts with `re_...`)

### Step 3: Add API Key to `.env` File

Open `server/.env` and **replace** your old SMTP settings with:

```env
# Old Gmail SMTP settings (DELETE THESE):
# SMTP_HOST=smtp.gmail.com
# SMTP_PORT=587
# SMTP_USER=your_email@gmail.com
# SMTP_PASS=your_app_password

# NEW Resend API Key (ADD THIS):
RESEND_API_KEY=re_your_actual_api_key_here
```

### Step 4: Test It!

Restart your server:
```bash
npm run dev
```

Run the test script:
```bash
node server/test-resend.js
```

You should see `✅ Test email sent successfully!` and receive an email at your Gmail!

---

## ⚠️ IMPORTANT: Test Mode Limitations

**Your Resend account starts in TEST MODE**. This means:

- ❌ You can ONLY send emails to: **ajcarpentrycapecod@gmail.com** (your account)
- ❌ Emails to other addresses (subcontractors) will be BLOCKED
- ✅ Perfect for testing the system works

### To Send to All Subcontractors:

You MUST verify a custom domain:

1. Go to https://resend.com/domains
2. Click "Add Domain"
3. Enter `ajhomebuilder.com` (or your domain)
4. Add the DNS records Resend provides to your domain host
5. Wait for verification (~5-30 minutes)
6. Update `server/services/emailService.js` line 120:
   ```javascript
   from: 'AJ Home Builders <notifications@ajhomebuilder.com>'
   ```

### Testing Without a Domain:

For now, all emails will go to your Gmail. To test:

1. Change subcontractor emails in database to `ajcarpentrycapecod@gmail.com`
2. Run the notification check
3. Verify emails arrive correctly
4. Once domain is verified, change back to real emails

---

## 📧 Email Features:

### ✅ What Works Now:

- **Certificate expiration notifications** (14 days, 7 days, 1 day, expired, etc.)
- **Daily summary emails** to contact@ajhomebuilder.com
- **Beautiful HTML emails** with your logo
- **Automatic retries** if sending fails
- **Cron job** runs daily at 9:00 AM

### 📊 Free Tier Limits:

- **3,000 emails/month**
- **100 emails/day**
- **Perfect for your needs!**

---

## 🎯 Next Steps:

### Optional: Verify Your Domain

For production, you should verify your email domain:

1. Go to **Domains** in Resend dashboard
2. Add your domain (e.g., `ajhomebuilder.com`)
3. Add DNS records they provide
4. Once verified, update `from` email in code from:
   ```javascript
   from: 'AJ Home Builders <onboarding@resend.dev>'
   ```
   to:
   ```javascript
   from: 'AJ Home Builders <noreply@ajhomebuilder.com>'
   ```

---

## 🔧 Troubleshooting:

### "Email not configured" error?
- Make sure `RESEND_API_KEY` is in your `server/.env` file
- Restart your server after adding the key

### Not receiving emails?
- Check Resend dashboard for delivery logs
- Verify recipient email address
- Check spam folder

### Want to go back to Gmail?
The old Gmail version is backed up:
```bash
cd server/services
mv notificationService.js notificationService-resend.js
mv notificationService-old-gmail.js notificationService.js
```

---

## 📚 More Info:

- Resend Docs: https://resend.com/docs
- API Reference: https://resend.com/docs/api-reference
- Dashboard: https://resend.com/overview

---

**That's it! Much simpler than Gmail SMTP!** 🎉

