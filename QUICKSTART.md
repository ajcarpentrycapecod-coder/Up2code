# Quick Start Guide

## Prerequisites
- Node.js (v14 or higher)
- npm (comes with Node.js)

## Setup Steps

1. **Install Dependencies**
   ```bash
   npm install
   cd client
   npm install
   cd ..
   ```

2. **Configure Email (Optional)**
   Create a `.env` file in the root directory:
   ```
   PORT=5000
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-app-password
   ```
   
   **Note**: For Gmail, you'll need to generate an "App Password" in your Google Account settings.

3. **Start the Application**
   ```bash
   npm run dev
   ```
   
   This will start both the backend server (port 5000) and frontend (port 3000).

4. **Access the Application**
   - Open your browser and go to: http://localhost:3000
   - The backend API will be available at: http://localhost:5000

## First Steps

1. Click "Create New" to add your first subcontractor
2. Enter company name and email
3. Click on the subcontractor to view details
4. Upload a certificate (PDF or image)
5. Enter the expiration dates for Workers Comp and Liability
6. Save the dates

## Features Overview

- **Home Screen**: Shows all subcontractors with expiring/expired certificates
  - Orange badge = Expiring within 2 weeks
  - Red badge = Already expired
- **All Subcontractors**: View all subcontractors in your database
- **Create New**: Add a new subcontractor
- **Subcontractor Detail**: Upload certificates and manage expiration dates
- **Send Notifications**: Bulk email all subcontractors with expiring/expired certificates

## Troubleshooting

### Email Not Working?
- Make sure you've configured the `.env` file with valid SMTP credentials
- For Gmail, enable "Less secure app access" or use an App Password
- The app will still function without email configuration, but won't send notifications

### File Upload Issues?
- Make sure the `server/uploads` directory exists and is writable
- Check file size (max 10MB)
- Supported formats: PDF, JPG, JPEG, PNG

### Database Issues?
- The database file (`subcontractors.db`) is created automatically
- If you need to reset, delete `subcontractors.db` and restart the server

