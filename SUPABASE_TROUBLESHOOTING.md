# Supabase Connection Issue - DNS Error

## Problem
Your app is getting a DNS error when trying to connect to Supabase:
```
Error: getaddrinfo ENOTFOUND kfpylzitgmkpsvhbpkhj.supabase.co
```

This means the Supabase project URL cannot be found.

## Possible Causes

### 1. Project is Paused (Most Likely)
Free tier Supabase projects pause after 7 days of inactivity. You need to reactivate it.

**Solution:**
1. Go to https://supabase.com/dashboard
2. Sign in to your account
3. Look for your project - it might show as "Paused" or "Inactive"
4. Click on the project
5. Click "Restore" or "Resume" to reactivate it
6. Wait a few minutes for it to come back online

### 2. Project Was Deleted
If the project was deleted, you'll need to create a new one.

**Solution:**
1. Go to https://supabase.com/dashboard
2. Click "New Project"
3. Fill in the details
4. Copy the new project URL and service role key
5. Update your `server/.env` file with the new credentials
6. Run the SQL migration script (server/supabase-migration.sql) in the new project

### 3. Wrong Project Reference ID
The project ID in your .env might be incorrect.

**Solution:**
1. Go to https://supabase.com/dashboard
2. Select your project
3. Go to Settings → API
4. Copy the correct "Project URL" (should be like `https://xxxxx.supabase.co`)
5. Copy the "service_role" key (not the anon key)
6. Update your `server/.env` file

## How to Fix

### Step 1: Check Your Supabase Dashboard
1. Visit https://supabase.com/dashboard
2. See if your project exists and is active
3. If paused, click "Restore"

### Step 2: Get Correct Credentials
1. In Supabase Dashboard, go to your project
2. Go to **Settings** → **API**
3. Copy:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **service_role key** (under "Project API keys")

### Step 3: Update Your .env File
Edit `server/.env` and update:
```
SUPABASE_URL=https://your-actual-project-id.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-actual-service-role-key
```

### Step 4: Run Migration SQL
If this is a new project or tables don't exist:
1. Go to **SQL Editor** in Supabase Dashboard
2. Run the contents of `server/supabase-migration.sql`
3. Create the `certificates` storage bucket

### Step 5: Test Connection
Run: `node server/test-supabase-connection.js`

## Quick Check
Try accessing your Supabase project URL directly in a browser:
- https://kfpylzitgmkpsvhbpkhj.supabase.co

If it doesn't load, the project doesn't exist or is paused.

## Alternative: Use SQLite Instead
If you want to avoid Supabase issues, we can switch back to SQLite (local database file). Let me know if you'd prefer this option.



