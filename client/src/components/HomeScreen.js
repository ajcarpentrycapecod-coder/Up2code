import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './HomeScreen.css';

const HomeScreen = ({ onSubcontractorClick }) => {
  const [expiringSubcontractors, setExpiringSubcontractors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sendingNotifications, setSendingNotifications] = useState(false);
  const [triggeringAutomated, setTriggeringAutomated] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');

  useEffect(() => {
    fetchExpiringSubcontractors();
  }, []);

  const fetchExpiringSubcontractors = async () => {
    try {
      const response = await axios.get('/api/subcontractors/expiring');
      setExpiringSubcontractors(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching expiring subcontractors:', error);
      setExpiringSubcontractors([]);
    } finally {
      setLoading(false);
    }
  };

  const sendNotifications = async () => {
    setSendingNotifications(true);
    try {
      const response = await axios.post('/api/email/send-bulk-notifications');
      alert(`Notifications sent to ${response.data.count} subcontractors`);
      fetchExpiringSubcontractors();
    } catch (error) {
      console.error('Error sending notifications:', error);
      alert('Error sending notifications. Please check console for details.');
    } finally {
      setSendingNotifications(false);
    }
  };

  const testEmailConnection = async () => {
    setTestingEmail(true);
    setNotificationMessage('');
    try {
      const response = await axios.post('/api/email/test-email');
      if (response.data.success) {
        setNotificationMessage(`✓ Test email sent successfully! Check ${response.data.config.user} for the test email.`);
      } else {
        setNotificationMessage(`⚠️ ${response.data.message || 'Test failed'}`);
      }
      setTimeout(() => setNotificationMessage(''), 10000);
    } catch (error) {
      console.error('Test email error:', error);
      const errorMsg = error.response?.data?.message || error.response?.data?.error || error.message;
      const errorCode = error.response?.data?.code || '';
      setNotificationMessage(`⚠️ Email test failed: ${errorMsg} ${errorCode ? `(Code: ${errorCode})` : ''}. Check terminal for details.`);
      setTimeout(() => setNotificationMessage(''), 15000);
    } finally {
      setTestingEmail(false);
    }
  };

  const triggerAutomatedNotifications = async () => {
    setTriggeringAutomated(true);
    setNotificationMessage('');
    try {
      const response = await axios.post('/api/email/trigger-notifications');
      
      // Check if email is not configured
      if (response.data.error === 'Email not configured' || !response.data.emailConfigured) {
        setNotificationMessage('⚠️ Email not configured! Please set up SMTP_USER and SMTP_PASS in your .env file in the server folder.');
        setTimeout(() => setNotificationMessage(''), 10000);
        return;
      }
      
      const count = response.data.count || 0;
      if (count > 0) {
        setNotificationMessage(`✓ Automated notifications sent to ${count} subcontractor${count > 1 ? 's' : ''}.`);
      } else {
        setNotificationMessage('✓ Notification check completed. No notifications were needed at this time.');
      }
      // Clear message after 5 seconds
      setTimeout(() => setNotificationMessage(''), 5000);
      fetchExpiringSubcontractors();
    } catch (error) {
      console.error('Error triggering automated notifications:', error);
      let errorMessage = error.response?.data?.message || error.response?.data?.error || 'Error triggering notifications.';
      
      // Show detailed error if available
      if (error.response?.data?.errors && error.response.data.errors.length > 0) {
        errorMessage += ' Errors: ' + error.response.data.errors.join(', ');
      }
      
      setNotificationMessage(`⚠️ ${errorMessage} Check the server terminal for details.`);
      setTimeout(() => setNotificationMessage(''), 15000);
    } finally {
      setTriggeringAutomated(false);
    }
  };

  const getStatusClass = (status) => {
    if (status === 'expired') return 'expired';
    if (status === 'expiring') return 'expiring';
    return '';
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const getDaysUntilExpiry = (dateString) => {
    if (!dateString) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = new Date(dateString);
    expiry.setHours(0, 0, 0, 0);
    const diffTime = expiry - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  if (loading) {
    return <div className="card">Loading...</div>;
  }

  return (
    <div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h2>Expiring & Expired Certificates</h2>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button 
              className="button" 
              onClick={testEmailConnection}
              disabled={testingEmail}
              style={{ backgroundColor: '#9b59b6' }}
            >
              {testingEmail ? 'Testing...' : 'Test Email Connection'}
            </button>
            {expiringSubcontractors.length > 0 && (
              <button 
                className="button button-success" 
                onClick={sendNotifications}
                disabled={sendingNotifications}
              >
                {sendingNotifications ? 'Sending...' : 'Send Bulk Notifications'}
              </button>
            )}
          </div>
        </div>
        
        {notificationMessage && (
          <div style={{
            padding: '0.75rem 1rem',
            marginBottom: '1rem',
            borderRadius: '8px',
            backgroundColor: notificationMessage.includes('Error') ? '#f8d7da' : '#d4edda',
            color: notificationMessage.includes('Error') ? '#721c24' : '#155724',
            border: `1px solid ${notificationMessage.includes('Error') ? '#f5c6cb' : '#c3e6cb'}`
          }}>
            {notificationMessage}
          </div>
        )}
        
        {expiringSubcontractors.length === 0 ? (
          <div className="empty-state">
            <h3>✅ All certificates are up to date!</h3>
            <p>No expiring or expired certificates found.</p>
          </div>
        ) : (
          <div className="subcontractor-list">
            {expiringSubcontractors.map((sub) => {
              const workersCompDays = getDaysUntilExpiry(sub.workers_comp_expiry);
              const liabilityDays = getDaysUntilExpiry(sub.liability_expiry);
              
              return (
                <div
                  key={sub.id}
                  className={`subcontractor-item ${getStatusClass(sub.status)}`}
                  onClick={() => onSubcontractorClick(sub)}
                >
                  <div className="subcontractor-info">
                    <h3>{sub.company_name}</h3>
                    <p>{sub.email}</p>
                    <div className="subcontractor-dates">
                      <div className="date-item">
                        <strong>Workers Comp:</strong>{' '}
                        {formatDate(sub.workers_comp_expiry)}
                        {workersCompDays !== null && (
                          <span className={`status-badge ${
                            workersCompDays < 0 ? 'status-expired' : 
                            workersCompDays <= 14 ? 'status-expiring' : 
                            'status-normal'
                          }`}>
                            {workersCompDays < 0 
                              ? `Expired ${Math.abs(workersCompDays)} days ago`
                              : `${workersCompDays} days left`
                            }
                          </span>
                        )}
                      </div>
                      <div className="date-item">
                        <strong>Liability:</strong>{' '}
                        {formatDate(sub.liability_expiry)}
                        {liabilityDays !== null && (
                          <span className={`status-badge ${
                            liabilityDays < 0 ? 'status-expired' : 
                            liabilityDays <= 14 ? 'status-expiring' : 
                            'status-normal'
                          }`}>
                            {liabilityDays < 0 
                              ? `Expired ${Math.abs(liabilityDays)} days ago`
                              : `${liabilityDays} days left`
                            }
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="status-indicator">
                    <span className={`status-badge ${
                      sub.status === 'expired' ? 'status-expired' : 'status-expiring'
                    }`}>
                      {sub.status === 'expired' ? 'EXPIRED' : 'EXPIRING SOON'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default HomeScreen;

