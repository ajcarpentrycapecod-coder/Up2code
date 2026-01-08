# Fixing Office 365 SMTP AUTH Error

## Error Message
```
535 5.7.139 Authentication unsuccessful, SmtpClientAuthentication is disabled for the Tenant
```

## Solution 1: Enable SMTP AUTH (Recommended if you have admin access)

1. **Go to Office 365 Admin Center:**
   - Visit: https://admin.microsoft.com
   - Sign in with an admin account

2. **Navigate to Email Settings:**
   - Go to **Settings** → **Email** → **Email authentication**
   - Or search for "SMTP AUTH" in the admin center

3. **Enable SMTP AUTH:**
   - Find the setting for "SMTP AUTH" or "Authenticated SMTP"
   - Enable it for your tenant
   - Save the changes

4. **Wait and Test:**
   - Wait 5-10 minutes for changes to propagate
   - Try the "Test Email Connection" button again

## Solution 2: Use SendGrid (Alternative Email Service)

If you can't enable SMTP AUTH, we can switch to SendGrid:

1. **Sign up for SendGrid:**
   - Go to: https://sendgrid.com
   - Create a free account (100 emails/day free)

2. **Get API Key:**
   - Go to Settings → API Keys
   - Create a new API key
   - Copy the key

3. **Update .env file:**
   ```
   SMTP_HOST=smtp.sendgrid.net
   SMTP_PORT=587
   SMTP_USER=apikey
   SMTP_PASS=your-sendgrid-api-key-here
   ```

4. **Restart server and test**

## Solution 3: Contact Your IT Admin

If you don't have admin access, contact your IT administrator and ask them to:
- Enable SMTP AUTH for the tenant
- Or provide an app password if MFA is enabled
- Or set up a service account with SMTP permissions

