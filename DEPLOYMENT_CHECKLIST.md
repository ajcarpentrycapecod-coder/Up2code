# Deployment Checklist

## ✅ Completed Setup

- [x] Created `vercel.json` configuration
- [x] Created `.gitignore` file
- [x] Created `.vercelignore` file
- [x] Updated CORS configuration in `server/index.js`
- [x] Added build scripts to `package.json`
- [x] Created deployment documentation

## 📋 Next Steps

### Step 1: Install Git (if not installed)
Download and install Git from: https://git-scm.com/download/win

### Step 2: Push Code to GitHub

1. **Create a GitHub repository**
   - Go to https://github.com/new
   - Name it (e.g., "subcontractor-manager")
   - Don't initialize with README (we already have one)
   - Click "Create repository"

2. **Push your code**
   Open PowerShell in your project directory and run:
   \`\`\`bash
   git init
   git add .
   git commit -m "Initial commit - ready for deployment"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO-NAME.git
   git push -u origin main
   \`\`\`

### Step 3: Deploy Backend to Railway

1. **Go to Railway**
   - Visit https://railway.app
   - Sign up with GitHub

2. **Create New Project**
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your repository

3. **Configure Settings**
   - Railway auto-detects Node.js
   - Go to Settings → Set Start Command: \`node server/index.js\`

4. **Add Environment Variables**
   Go to Variables tab and add:
   \`\`\`
   SUPABASE_URL=https://kfpylzitgmkpsvhbpkhj.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtmcHlseml0Z21rcHN2aGJwa2hqIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MzQ3Mzk2OCwiZXhwIjoyMDc5MDQ5OTY4fQ.PMR5xo16xGE0WFWfAbYy7VgWdnZLOz6qE3hOjvYJC-Q
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=ajcarpentrycapecod@gmail.com
   SMTP_PASS=taajqxbcxmoqqphv
   GEMINI_API_KEY=AIzaSyAtfKvRYpwUJ4SKfn32Yd070yof_kHTSbk
   PORT=5000
   \`\`\`

5. **Deploy**
   - Railway will automatically deploy
   - Copy your backend URL (e.g., \`https://yourapp.up.railway.app\`)

### Step 4: Deploy Frontend to Vercel

1. **Go to Vercel**
   - Visit https://vercel.com/signup
   - Sign up with GitHub

2. **Import Project**
   - Click "Add New" → "Project"
   - Import your GitHub repository

3. **Configure Build Settings**
   - **Framework Preset**: Create React App
   - **Root Directory**: \`client\`
   - **Build Command**: \`npm run build\`
   - **Output Directory**: \`build\`
   - **Install Command**: \`npm install\`

4. **Add Environment Variable**
   - Go to Project Settings → Environment Variables
   - Add:
     \`\`\`
     REACT_APP_API_URL=https://your-railway-url.up.railway.app
     \`\`\`
   - Replace with your actual Railway backend URL

5. **Update vercel.json**
   Before deploying, update \`vercel.json\` with your Railway URL:
   \`\`\`json
   {
     "rewrites": [
       {
         "source": "/api/:path*",
         "destination": "https://your-railway-url.up.railway.app/api/:path*"
       }
     ]
   }
   \`\`\`

6. **Deploy**
   - Click "Deploy"
   - Wait for build to complete
   - Copy your Vercel URL (e.g., \`https://yourapp.vercel.app\`)

### Step 5: Update Backend CORS

1. **Update Railway Environment Variable**
   - In Railway dashboard, add:
     \`\`\`
     FRONTEND_URL=https://yourapp.vercel.app
     \`\`\`
   - Replace with your actual Vercel URL

2. **Redeploy Backend**
   - Railway will auto-redeploy with new env var

### Step 6: Test Your Deployment

Visit your Vercel URL and test:
- [ ] View subcontractors list
- [ ] Create new subcontractor
- [ ] Upload certificate
- [ ] Check expiring certificates
- [ ] Send test email notification

## 🔧 Troubleshooting

### API calls failing
- Check Network tab in browser DevTools
- Verify REACT_APP_API_URL is set correctly in Vercel
- Ensure Railway backend is running (check logs)

### CORS errors
- Verify FRONTEND_URL is set in Railway
- Check that Vercel URL is correct
- Redeploy backend after changing CORS settings

### Build errors on Vercel
- Check build logs in Vercel dashboard
- Ensure all dependencies are in \`client/package.json\`
- Try clearing Vercel cache and redeploying

### Backend not starting on Railway
- Check Railway logs for errors
- Verify all environment variables are set
- Ensure Supabase project is active (not paused)

## 📝 Important Notes

- **Environment Variables**: Must be set in both Railway (backend) and Vercel (frontend)
- **CORS**: Backend must allow your Vercel domain
- **Supabase**: Keep project active (free tier pauses after 7 days)
- **Automatic Deployments**: Every push to main branch will auto-deploy

## 🎉 You're Done!

Once deployed:
- Frontend: https://yourapp.vercel.app
- Backend: https://yourapp.up.railway.app
- Database: Supabase (already configured)

Your app is now live and accessible from anywhere!



