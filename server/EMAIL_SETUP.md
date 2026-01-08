# Email Setup Instructions

## Quick Setup for Gmail

1. **Create a `.env` file** in the `server` folder with this content:

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password-here
```

2. **Get a Gmail App Password:**
   - Go to: https://myaccount.google.com/apppasswords
   - Sign in to your Google account
   - Select "Mail" and "Other (Custom name)"
   - Enter "AJ Home Builders" as the name
   - Click "Generate"
   - Copy the 16-character password (it will look like: `abcd efgh ijkl mnop`)
   - Remove the spaces and paste it as `SMTP_PASS` in your `.env` file

3. **Restart your server** after creating the `.env` file

## For Outlook/Hotmail

```
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_USER=your-email@outlook.com
SMTP_PASS=your-password
```

## For Yahoo Mail

```
SMTP_HOST=smtp.mail.yahoo.com
SMTP_PORT=587
SMTP_USER=your-email@yahoo.com
SMTP_PASS=your-app-password
```

## Important Notes

- **Gmail requires an App Password**, not your regular password
- The `.env` file should be in the `server` folder
- Never commit the `.env` file to git (it's already in .gitignore)
- After creating/updating `.env`, you must restart the server

## Testing

After setup, click "Trigger Automated Notifications" on the home page. You should see:
- ✓ Success message if emails are sent
- ⚠️ Error message if configuration is missing or incorrect

