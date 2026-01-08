# Subcontractor Certificate Manager

A full-stack application for managing subcontractor insurance certificates with automated expiration tracking and notifications.

## Features

- 📋 **Subcontractor Management**: Add, view, and manage subcontractors
- 📄 **Certificate Upload**: Upload and track insurance certificates (Workers Comp & Liability)
- 🤖 **AI Date Extraction**: Automatically extract expiration dates from PDFs using Google Gemini AI
- ⏰ **Expiration Tracking**: Monitor certificates expiring within 14 days
- 📧 **Email Notifications**: Automated daily notifications for expiring certificates
- 🔐 **Secure Storage**: Supabase for database and file storage

## Tech Stack

### Frontend
- React 18
- Axios for API calls
- CSS for styling

### Backend
- Node.js + Express
- Supabase (PostgreSQL + Storage)
- Google Gemini AI for PDF extraction
- Nodemailer for email notifications
- Node-cron for scheduled tasks

## Prerequisites

- Node.js 18+ and npm
- Supabase account
- Google Gemini API key (optional, for date extraction)
- Gmail account with App Password (for email notifications)

## Local Development Setup

### 1. Clone and Install

\`\`\`bash
git clone <your-repo-url>
cd Up2Date
npm install
cd client && npm install && cd ..
\`\`\`

### 2. Configure Supabase

1. Create a Supabase project at https://supabase.com
2. Run the SQL migration script:
   - Go to SQL Editor in Supabase Dashboard
   - Copy contents of \`server/supabase-migration.sql\`
   - Run the script
3. Create a Storage bucket named \`certificates\` (set to Public)

### 3. Set Environment Variables

Create \`server/.env\`:

\`\`\`env
PORT=5000

# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Email (Gmail)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-specific-password

# Gemini AI (optional)
GEMINI_API_KEY=your-gemini-api-key

# Frontend URL
FRONTEND_URL=http://localhost:3000
\`\`\`

### 4. Run the App

\`\`\`bash
npm run dev
\`\`\`

- Frontend: http://localhost:3000
- Backend: http://localhost:5000

## Deployment

See [VERCEL_DEPLOYMENT.md](./VERCEL_DEPLOYMENT.md) for detailed deployment instructions.

### Quick Deployment Steps

1. **Backend**: Deploy to Railway, Render, or Heroku
2. **Frontend**: Deploy to Vercel
3. **Configure**: Update CORS and environment variables

## Project Structure

\`\`\`
Up2Date/
├── client/                 # React frontend
│   ├── public/
│   └── src/
│       ├── components/     # React components
│       ├── App.js
│       └── index.js
├── server/                 # Express backend
│   ├── routes/            # API routes
│   ├── services/          # Business logic
│   ├── database.js        # Supabase client
│   └── index.js           # Server entry point
├── package.json           # Root dependencies
├── vercel.json           # Vercel configuration
└── README.md
\`\`\`

## API Endpoints

### Subcontractors
- \`GET /api/subcontractors\` - List all subcontractors
- \`GET /api/subcontractors/expiring\` - Get expiring certificates
- \`GET /api/subcontractors/:id\` - Get single subcontractor
- \`POST /api/subcontractors\` - Create subcontractor
- \`PUT /api/subcontractors/:id\` - Update subcontractor
- \`DELETE /api/subcontractors/:id\` - Delete subcontractor

### Certificates
- \`POST /api/certificates/upload\` - Upload certificate
- \`PUT /api/certificates/:id/dates\` - Update expiration dates
- \`DELETE /api/certificates/:id\` - Delete certificate

### Email
- \`POST /api/email/send-notification\` - Send single notification
- \`POST /api/email/send-bulk-notifications\` - Send bulk notifications
- \`POST /api/email/trigger-notifications\` - Trigger automated check
- \`POST /api/email/test\` - Test email configuration

### Settings
- \`GET /api/settings/gemini-status\` - Check Gemini API status
- \`POST /api/settings/gemini-key\` - Update Gemini API key

## Automated Notifications

The app automatically checks for expiring certificates daily at 9:00 AM and sends email notifications to subcontractors.

To manually trigger: Click "Trigger Automated Notification Check" on the home screen.

## Troubleshooting

### Supabase Connection Issues
- Ensure project is not paused (free tier pauses after 7 days)
- Verify credentials in \`.env\`
- Check that tables exist (run migration SQL)

### Email Not Sending
- Verify Gmail App Password is correct
- Check SMTP settings in \`.env\`
- Test connection using "Test Email Connection" button

### Date Extraction Not Working
- Verify Gemini API key is set
- Check API quota/limits
- Manually enter dates if needed

## License

ISC

## Support

For issues or questions, please open an issue on GitHub.
