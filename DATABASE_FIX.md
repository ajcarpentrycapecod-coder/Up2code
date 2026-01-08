# Database Fix Instructions

## Problem
Your database is showing no subcontractors or certificates. This is because the Supabase tables may not exist or are empty.

## Solution: Run the Migration SQL

### Step 1: Open Supabase Dashboard
1. Go to: https://supabase.com/dashboard
2. Sign in to your account
3. Select your project (ID: `kfpylzitgmkpsvhbpkhj`)

### Step 2: Run the SQL Migration Script
1. In the Supabase Dashboard, click **SQL Editor** in the left sidebar
2. Click **New Query**
3. Open the file `server/supabase-migration.sql` in this project
4. Copy **ALL** the contents of that file
5. Paste it into the SQL Editor
6. Click **Run** (or press Ctrl+Enter)
7. You should see "Success. No rows returned" - this is normal

### Step 3: Verify Tables Were Created
1. In Supabase Dashboard, click **Table Editor** in the left sidebar
2. You should see these tables:
   - `subcontractors`
   - `certificates`
   - `upload_tokens`

### Step 4: Create Storage Bucket (for file uploads)
1. In Supabase Dashboard, click **Storage** in the left sidebar
2. Click **New bucket**
3. Name it: `certificates`
4. Set it to **Public**
5. Click **Create bucket**

### Step 5: Restart Your App
1. Stop your app (Ctrl+C if running)
2. Run: `npm run dev`
3. Check the console - you should see "✓ Connected to Supabase database"
4. Open http://localhost:3000 in your browser

## If Data Was Lost

If you had data before and it's gone:

1. **Check Supabase Backups**: 
   - Go to Supabase Dashboard → Settings → Database
   - Check if there are any backups available

2. **Check Local Files**:
   - Your certificate PDFs are still in `server/uploads/` folder
   - You can re-upload them after recreating subcontractors

3. **Manual Recovery**:
   - You'll need to manually re-add your subcontractors
   - Then re-upload the certificate files

## Verify Everything Works

After running the migration:
1. Try creating a new subcontractor in the app
2. Try uploading a certificate
3. Check that data appears in Supabase Table Editor

## Need Help?

If you still see errors:
1. Check the server console for error messages
2. Verify your `.env` file has the correct Supabase credentials
3. Make sure your Supabase project is active (not paused)



