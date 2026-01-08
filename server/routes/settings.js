const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

const envPath = path.join(__dirname, '..', '.env');

// Check if Gemini API key is configured
router.get('/gemini-status', (req, res) => {
  try {
    // Reload .env to get latest values
    require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), override: true });
    const configured = !!process.env.GEMINI_API_KEY;
    const keyLength = process.env.GEMINI_API_KEY ? process.env.GEMINI_API_KEY.length : 0;
    res.json({ 
      configured,
      keyLength: configured ? keyLength : 0
    });
  } catch (error) {
    console.error('Error checking Gemini status:', error);
    res.status(500).json({ error: 'Failed to check API key status' });
  }
});

// Save Gemini API key to .env file
router.post('/gemini-key', (req, res) => {
  try {
    const { apiKey } = req.body;

    if (!apiKey || typeof apiKey !== 'string' || !apiKey.trim()) {
      return res.status(400).json({ error: 'API key is required' });
    }

    // Read existing .env file if it exists
    let envContent = '';
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
    }

    // Remove existing GEMINI_API_KEY line if present
    const lines = envContent.split('\n').filter(line => {
      return !line.trim().startsWith('GEMINI_API_KEY=');
    });

    // Add or update GEMINI_API_KEY
    lines.push(`GEMINI_API_KEY=${apiKey.trim()}`);

    // Write back to .env file
    fs.writeFileSync(envPath, lines.join('\n'), 'utf8');

    // Update process.env for current session
    process.env.GEMINI_API_KEY = apiKey.trim();
    
    // Reload .env file to ensure all services pick up the change
    require('dotenv').config({ path: envPath, override: true });

    console.log('✓ Gemini API key saved successfully');

    res.json({ 
      success: true, 
      message: 'API key saved successfully' 
    });
  } catch (error) {
    console.error('Error saving Gemini API key:', error);
    res.status(500).json({ error: 'Failed to save API key' });
  }
});

module.exports = router;

