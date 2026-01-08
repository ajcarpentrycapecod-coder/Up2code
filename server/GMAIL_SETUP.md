# Gmail Email Setup Instructions

## Step 1: Get Your Gmail App Password

Gmail requires an "App Password" (not your regular password) for security.

1. **Go to Google Account Settings:**
   - Visit: https://myaccount.google.com/apppasswords
   - Sign in with your Gmail account

2. **Enable 2-Step Verification (if not already enabled):**
   - If you see a message about 2-Step Verification, you need to enable it first
   - Go to: https://myaccount.google.com/security
   - Enable "2-Step Verification"
   - Follow the setup process

3. **Generate App Password:**
   - Go back to: https://myaccount.google.com/apppasswords
   - Select "Mail" as the app
   - Select "Other (Custom name)" as the device
   - Enter "AJ Home Builders Certificate System" (or any name)
   - Click "Generate"

4. **Copy the App Password:**
   - You'll see a 16-character password (like: `abcd efgh ijkl mnop`)
   - **Copy it immediately** - you won't be able to see it again!
   - Remove the spaces (it should be: `abcdefghijklmnop`)

## Step 2: Update .env File

1. **Open the .env file:**
   - Location: `C:\Users\AJ Home Builders\Documents\Up2Date\server\.env`

2. **Update with your Gmail credentials:**
   ```
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-16-character-app-password
   ```

3. **Replace:**
   - `your-email@gmail.com` with your actual Gmail address
   - `your-16-character-app-password` with the App Password you generated

4. **Save the file**

## Step 3: Restart Server

1. Stop the server (Ctrl+C in terminal)
2. Run `npm run dev` again

## Step 4: Test

1. Click "Test Email Connection" button
2. You should receive a test email at your Gmail address

## Important Notes

- **Use App Password, NOT your regular Gmail password**
- The App Password is 16 characters (no spaces)
- If you lose the App Password, generate a new one
- Each App Password can be used for multiple apps
- You can revoke App Passwords anytime from your Google Account

