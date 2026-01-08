# Supabase Migration Guide

This guide will help you complete the migration from SQLite to Supabase.

## Step 1: Run the SQL Migration Script

1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project (`kfpylzitgmkpsvhbpkhj`)
3. Navigate to **SQL Editor** (left sidebar)
4. Click **New Query**
5. Copy and paste the entire contents of `server/supabase-migration.sql`
6. Click **Run** (or press Ctrl+Enter)
7. Verify that all tables were created successfully

## Step 2: Create Supabase Storage Bucket

1. In your Supabase Dashboard, go to **Storage** (left sidebar)
2. Click **New bucket**
3. Name it: `certificates`
4. Set it to **Public** (or configure RLS if you prefer private access)
5. Click **Create bucket**

## Step 3: Verify Environment Variables

Check that your `server/.env` file contains:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=ajcarpentrycapecod@gmail.com
SMTP_PASS=taajqxbcxmoqqphv
SUPABASE_URL=https://kfpylzitgmkpsvhbpkhj.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtmcHlseml0Z21rcHN2aGJwa2hqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MzQ3Mzk2OCwiZXhwIjoyMDc5MDQ5OTY4fQ.PMR5xo16xGE0WFWfAbYy7VgWdnZLOz6qE3hOjvYJC-Q
```

## Step 4: Test the Connection

1. Start your server: `npm run dev`
2. Check the console for: `Connected to Supabase database`
3. If you see an error about tables not existing, make sure you ran Step 1

## Step 5: Migrate Existing Data (Optional)

If you have existing data in your SQLite database that you want to migrate:

1. Export your SQLite data to JSON or CSV
2. Use the Supabase Dashboard's **Table Editor** to manually import data, OR
3. Create a migration script to transfer data programmatically

**Note:** Your existing certificate files in the `server/uploads/` folder will need to be manually uploaded to Supabase Storage if you want to preserve them. The new system will store files directly in Supabase Storage going forward.

## What Changed

### Database
- ✅ SQLite → Supabase (PostgreSQL)
- ✅ All queries converted to Supabase client
- ✅ File storage moved to Supabase Storage

### File Uploads
- ✅ Files now upload directly to Supabase Storage
- ✅ File URLs are stored in the database
- ✅ No more local `server/uploads/` folder needed

### API Routes
- ✅ All routes now use async/await with Supabase
- ✅ Error handling improved
- ✅ Same API endpoints, different backend

## Troubleshooting

### "Table doesn't exist" error
- Make sure you ran the SQL migration script (Step 1)

### "Storage bucket not found" error
- Make sure you created the `certificates` bucket in Supabase Storage (Step 2)

### "Missing Supabase credentials" error
- Check your `server/.env` file has `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`

### Files not uploading
- Verify the Storage bucket is set to **Public** (or configure proper RLS policies)
- Check that the bucket name is exactly `certificates`

## Next Steps

1. Test creating a new subcontractor
2. Test uploading a certificate
3. Verify emails are still working
4. Check that the notification scheduler runs correctly

Your app is now fully migrated to Supabase! 🎉


