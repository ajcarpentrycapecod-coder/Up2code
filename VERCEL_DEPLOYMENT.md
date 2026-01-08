# Vercel Deployment Guide

This guide will help you deploy your Subcontractor Manager app to Vercel.

## Architecture

- **Frontend (React)**: Deployed on Vercel
- **Backend (Express API)**: Needs to be deployed separately (see options below)
- **Database**: Supabase (already configured)

## Prerequisites

1. Vercel account (sign up at https://vercel.com)
2. GitHub/GitLab account (recommended) or Vercel CLI
3. Backend hosting service (see Backend Deployment Options below)

---

## Part 1: Deploy Backend

The Express backend with file uploads, cron jobs, and email functionality works best on a traditional Node.js hosting service.

### Backend Deployment Options:

#### Option A: Railway (Recommended)
1. Go to https://railway.app
2. Sign up with GitHub
3. Click "New Project" → "Deploy from GitHub repo"
4. Select your repository
5. Railway will auto-detect Node.js
6. Add environment variables in Railway dashboard:
   ```
   SUPABASE_URL=https://kfpylzitgmkpsvhbpkhj.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-key-here
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=ajcarpentrycapecod@gmail.com
   SMTP_PASS=your-smtp-password
   GEMINI_API_KEY=your-gemini-key
   PORT=5000
   ```
7. In Settings → Set:
   - **Root Directory**: leave empty or `.`
   - **Start Command**: `node server/index.js`
8. Deploy and copy the URL (e.g., `https://yourapp.railway.app`)

#### Option B: Render
1. Go to https://render.com
2. Create a new "Web Service"
3. Connect your GitHub repository
4. Configure:
   - **Build Command**: `npm install`
   - **Start Command**: `node server/index.js`
   - **Environment**: Node
5. Add the same environment variables as above
6. Deploy and copy the URL

#### Option C: Heroku
1. Install Heroku CLI
2. Run: `heroku create your-app-name`
3. Set environment variables:
   ```bash
   heroku config:set SUPABASE_URL=your-url
   heroku config:set SUPABASE_SERVICE_ROLE_KEY=your-key
   # ... etc
   ```
4. Deploy: `git push heroku main`

---

## Part 2: Deploy Frontend to Vercel

### Method 1: Deploy via Vercel Dashboard (Easiest)

1. **Push your code to GitHub**
   ```bash
   git init
   git add .
   git commit -m "Prepare for Vercel deployment"
   git branch -M main
   git remote add origin https://github.com/yourusername/your-repo.git
   git push -u origin main
   ```

2. **Go to Vercel Dashboard**
   - Visit https://vercel.com/dashboard
   - Click "Add New" → "Project"
   - Import your GitHub repository

3. **Configure Build Settings**
   - **Framework Preset**: Create React App
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `build`
   - **Install Command**: `npm install`

4. **Add Environment Variable**
   - Go to Project Settings → Environment Variables
   - Add:
     ```
     REACT_APP_API_URL=https://your-backend-url.railway.app
     ```
   - Replace with your actual backend URL from Part 1

5. **Update vercel.json**
   - Edit the `vercel.json` file in your project root
   - Replace `https://your-backend-url.com` with your actual backend URL:
   ```json
   {
     "version": 2,
     "buildCommand": "cd client && npm install && npm run build",
     "outputDirectory": "client/build",
     "framework": "create-react-app",
     "rewrites": [
       {
         "source": "/api/:path*",
         "destination": "https://your-actual-backend.railway.app/api/:path*"
       },
       {
         "source": "/:path*",
         "destination": "/index.html"
       }
     ]
   }
   ```

6. **Deploy**
   - Click "Deploy"
   - Vercel will build and deploy your app
   - You'll get a URL like: `https://your-app.vercel.app`

### Method 2: Deploy via Vercel CLI

1. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Login to Vercel**
   ```bash
   vercel login
   ```

3. **Deploy**
   ```bash
   vercel
   ```
   - Follow the prompts
   - Set root directory to `client`
   - Confirm settings

4. **Add Environment Variables**
   ```bash
   vercel env add REACT_APP_API_URL
   ```
   - Enter your backend URL when prompted

5. **Deploy to Production**
   ```bash
   vercel --prod
   ```

---

## Part 3: Configure CORS

Update your backend to allow requests from your Vercel domain:

1. Edit `server/index.js`
2. Update the CORS configuration:
   ```javascript
   app.use(cors({
     origin: [
       'http://localhost:3000',
       'https://your-app.vercel.app'  // Add your Vercel URL
     ],
     credentials: true
   }));
   ```

3. Redeploy your backend

---

## Part 4: Test Your Deployment

1. Visit your Vercel URL: `https://your-app.vercel.app`
2. Test functionality:
   - ✅ View subcontractors list
   - ✅ Create new subcontractor
   - ✅ Upload certificates
   - ✅ Send notifications
   - ✅ View expiring certificates

---

## Troubleshooting

### API Calls Failing
- Check that `REACT_APP_API_URL` is set correctly in Vercel
- Verify backend is running (visit `https://your-backend-url/api/health`)
- Check CORS configuration in backend

### Build Errors
- Clear Vercel cache: Settings → Clear Cache → Redeploy
- Check that all dependencies are in `package.json`
- Review build logs in Vercel dashboard

### Environment Variables Not Working
- Environment variables must start with `REACT_APP_` for React
- Redeploy after adding/changing env vars
- Variables are set at build time, not runtime

---

## Custom Domain (Optional)

1. Go to Vercel Project → Settings → Domains
2. Add your custom domain
3. Update DNS records as instructed
4. SSL certificate will be auto-generated

---

## Automatic Deployments

Once connected to GitHub:
- Every push to `main` branch auto-deploys to production
- Pull requests create preview deployments
- Rollback anytime from Vercel dashboard

---

## Alternative: Keep Backend Local

If you want to keep the backend running locally:

1. Use a service like ngrok to expose local backend:
   ```bash
   ngrok http 5000
   ```

2. Use the ngrok URL as your `REACT_APP_API_URL`

**Note**: This is only for testing, not recommended for production.

---

## Next Steps

1. Set up automatic backups for Supabase data
2. Configure custom domain
3. Set up monitoring (Vercel Analytics, Sentry, etc.)
4. Enable branch deployments for testing

Your app is now live! 🎉



