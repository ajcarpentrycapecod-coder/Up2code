# Run Configuration Summary

## Project Root Directory
```
C:\Users\AJ Home Builders\Documents\Up2Date
```

This is the main project root where the root `package.json` file is located.

## Fixed Issues

### 1. Path Issues with Spaces
- Updated `package.json` scripts to use quoted paths: `cd "client"` instead of `cd client`
- This prevents errors when the path contains spaces (like "AJ Home Builders")

### 2. VS Code/Cursor Configuration
Created `.vscode/tasks.json` and `.vscode/launch.json` to ensure commands run from the correct directory.

## Commands to Run the App

### From Terminal (Manual)
Navigate to the project root first:
```powershell
cd "C:\Users\AJ Home Builders\Documents\Up2Date"
```

Then run:
```powershell
npm run dev
```

This command:
- Starts the backend server on port 5000
- Starts the React frontend on port 3000
- Uses `concurrently` to run both simultaneously

### Alternative Commands

**Install all dependencies:**
```powershell
npm run install-all
```

**Run server only:**
```powershell
npm run server
```

**Run client only:**
```powershell
npm run client
```

## What Was Changed

### Files Modified:
1. **package.json** - Added quotes around "client" in scripts to handle Windows paths with spaces
2. **package.json** - Added `"start": "npm run dev"` script for convenience

### Files Created:
1. **.vscode/tasks.json** - Defines tasks that run from `${workspaceFolder}` (the project root)
2. **.vscode/launch.json** - Defines launch configuration for debugging

## Access the App

Once running, access the application at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000

## Future Usage

When you want to start the app manually:

1. Open PowerShell or Terminal
2. Navigate to the project root:
   ```powershell
   cd "C:\Users\AJ Home Builders\Documents\Up2Date"
   ```
3. Run:
   ```powershell
   npm run dev
   ```

The app will start both the backend and frontend servers automatically.

