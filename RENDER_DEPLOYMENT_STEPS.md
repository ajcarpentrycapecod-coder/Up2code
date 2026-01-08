# Render Deployment Steps

## ✅ You're logged into Render - Great!

Now follow these steps:

---

## Step 1: Install Git (Do this now)

1. In the Git download page that just opened:
   - Click **"Click here to download"** (the big button)
   - Run the installer
   - **Keep clicking "Next"** with all default options
   - Click "Finish"

2. **Close and reopen PowerShell** after Git installs

---

## Step 2: Create GitHub Repository

In the GitHub tab that opened:

1. **Repository name**: `subcontractor-manager`
2. **Description** (optional): "Subcontractor certificate management"
3. **Keep it Public** (or Private if you prefer)
4. **DON'T check** any of the "Initialize" boxes
5. Click **"Create repository"**

---

## Step 3: Push Your Code to GitHub

After Git is installed and GitHub repo is created, run these in PowerShell:

```powershell
cd "C:\Users\AJ Home Builders\Documents\Up2Date"

# Configure Git (replace with your info)
git config --global user.name "Your Name"
git config --global user.email "your-email@example.com"

# Initialize and push
git init
git add .
git commit -m "Initial commit for Render deployment"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/subcontractor-manager.git
git push -u origin main
```

**Replace `YOUR-USERNAME` with your actual GitHub username!**

---

## Step 4: Deploy on Render

Back in Render.com:

1. Click **"New +"** button (top right)
2. Select **"Web Service"**
3. Click **"Connect a repository"** → **"GitHub"**
4. Authorize Render to access GitHub
5. Select your `subcontractor-manager` repository

---

## Step 5: Configure Render Settings

On the setup page:

### Basic Settings:
- **Name**: `subcontractor-backend` (or any name)
- **Region**: Choose closest to you (e.g., Oregon, Ohio, etc.)
- **Branch**: `main`
- **Root Directory**: leave empty
- **Runtime**: `Node`
- **Build Command**: `npm install`
- **Start Command**: `node server/index.js`

### Environment Variables:
Click **"Add Environment Variable"** and add each of these:

```
SUPABASE_URL = https://kfpylzitgmkpsvhbpkhj.supabase.co
SUPABASE_SERVICE_ROLE_KEY = eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtmcHlseml0Z21rcHN2aGJwa2hqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MzQ3Mzk2OCwiZXhwIjoyMDc5MDQ5OTY4fQ.PMR5xo16xGE0WFWfAbYy7VgWdnZLOz6qE3hOjvYJC-Q
SMTP_HOST = smtp.gmail.com
SMTP_PORT = 587
SMTP_USER = ajcarpentrycapecod@gmail.com
SMTP_PASS = taajqxbcxmoqqphv
GEMINI_API_KEY = AIzaSyAtfKvRYpwUJ4SKfn32Yd070yof_kHTSbk
PORT = 5000
FRONTEND_URL = https://client-nine-mauve-78.vercel.app
NODE_ENV = production
```

### Instance Type:
- Select **"Free"** plan

Click **"Create Web Service"**

---

## Step 6: Wait for Deployment

Render will:
1. Clone your repository
2. Install dependencies
3. Start your server
4. Give you a URL like: `https://subcontractor-backend.onrender.com`

This takes 2-5 minutes.

---

## Step 7: Update Vercel Frontend

Once Render gives you the backend URL:

1. Go to: https://vercel.com/ajcarpentrycapecod-9917s-projects/client/settings/environment-variables

2. Add or update:
   - **Key**: `REACT_APP_API_URL`
   - **Value**: `https://your-render-url.onrender.com` (your actual URL)

3. Redeploy:
   ```powershell
   cd "C:\Users\AJ Home Builders\Documents\Up2Date\client"
   vercel --prod
   ```

---

## 🎉 Done!

Your full app will be live:
- **Frontend**: https://client-nine-mauve-78.vercel.app
- **Backend**: https://your-backend.onrender.com
- **Database**: Supabase (already working)

---

## Let me know when:
1. ✅ Git is installed
2. ✅ GitHub repo is created
3. ✅ Code is pushed to GitHub

Then I'll help you with the Render configuration!



