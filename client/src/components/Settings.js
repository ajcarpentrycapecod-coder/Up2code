import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Settings.css';

const Settings = ({ onBack }) => {
  const [apiKey, setApiKey] = useState('');
  const [isConfigured, setIsConfigured] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    // Check if API key is configured (without revealing it)
    checkApiKeyStatus();
  }, []);

  const checkApiKeyStatus = async () => {
    try {
      const response = await axios.get('/api/settings/gemini-status');
      setIsConfigured(response.data.configured);
    } catch (error) {
      console.error('Error checking API key status:', error);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    
    if (!apiKey.trim()) {
      setMessage('Please enter a Gemini API key');
      setTimeout(() => setMessage(''), 3000);
      return;
    }

    setSaving(true);
    setMessage('');

    try {
      await axios.post('/api/settings/gemini-key', { apiKey: apiKey.trim() });
      setMessage('✓ API key saved successfully! Date extraction is now enabled.');
      setIsConfigured(true);
      setApiKey(''); // Clear the field for security
      setTimeout(() => setMessage(''), 5000);
    } catch (error) {
      console.error('Error saving API key:', error);
      setMessage('✗ Failed to save API key. Please try again.');
      setTimeout(() => setMessage(''), 5000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="settings-container">
      <div className="settings-card">
        <div className="settings-header">
          <h2>Settings</h2>
          {onBack && (
            <button onClick={onBack} className="back-button">
              ← Back
            </button>
          )}
        </div>

        <div className="settings-section">
          <h3>Gemini API Configuration</h3>
          <p className="settings-description">
            Configure your Google Gemini API key to enable automatic date extraction from PDF certificates.
            Get your API key from{' '}
            <a 
              href="https://makersuite.google.com/app/apikey" 
              target="_blank" 
              rel="noopener noreferrer"
              className="link"
            >
              Google AI Studio
            </a>
          </p>

          <div className="api-key-status">
            <span className={`status-indicator ${isConfigured ? 'configured' : 'not-configured'}`}>
              {isConfigured ? '✓' : '○'}
            </span>
            <span className="status-text">
              {isConfigured 
                ? 'API key is configured' 
                : 'API key not configured'}
            </span>
          </div>

          <form onSubmit={handleSave} className="api-key-form">
            <div className="form-group">
              <label htmlFor="gemini-api-key">Gemini API Key</label>
              <input
                type="password"
                id="gemini-api-key"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={isConfigured ? "Enter a new API key to update" : "Enter your Gemini API key"}
                className="api-key-input"
                disabled={saving}
              />
              <small className="form-hint">
                {isConfigured 
                  ? 'API key is already configured. Enter a new key to update it.'
                  : 'Your API key will be securely stored and never displayed.'}
              </small>
            </div>

            {message && (
              <div className={`message ${message.startsWith('✓') ? 'success' : 'error'}`}>
                {message}
              </div>
            )}

            <button 
              type="submit" 
              className="save-button"
              disabled={saving || !apiKey.trim()}
            >
              {saving ? 'Saving...' : isConfigured ? 'Update API Key' : 'Save API Key'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Settings;

