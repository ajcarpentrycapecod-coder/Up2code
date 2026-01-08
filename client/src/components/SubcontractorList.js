import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './SubcontractorList.css';

const SubcontractorList = ({ onSubcontractorClick, onBack }) => {
  const [subcontractors, setSubcontractors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    fetchSubcontractors();
  }, []);

  const fetchSubcontractors = async () => {
    try {
      const response = await axios.get('/api/subcontractors');
      setSubcontractors(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      console.error('Error fetching subcontractors:', error);
      setSubcontractors([]);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'No certificate uploaded';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const getDateStatus = (dateString) => {
    if (!dateString) return 'missing';
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const twoWeeksFromNow = new Date();
    twoWeeksFromNow.setDate(twoWeeksFromNow.getDate() + 14);
    
    const date = new Date(dateString);
    
    if (date < today) return 'expired';
    if (date <= twoWeeksFromNow) return 'expiring';
    return 'normal';
  };

  const getOverallStatus = (certificate) => {
    if (!certificate) return 'missing';
    
    const workersStatus = getDateStatus(certificate.workers_comp_expiry);
    const liabilityStatus = getDateStatus(certificate.liability_expiry);
    
    if (workersStatus === 'missing' || liabilityStatus === 'missing') return 'missing';
    if (workersStatus === 'expired' || liabilityStatus === 'expired') return 'expired';
    if (workersStatus === 'expiring' || liabilityStatus === 'expiring') return 'expiring';
    return 'normal';
  };

  const handleBulkDownload = async () => {
    setDownloading(true);
    try {
      const response = await axios.get('/api/certificates/bulk-download', {
        responseType: 'blob'
      });
      
      // Create a blob URL and trigger download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `certificates-${new Date().toISOString().split('T')[0]}.zip`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error downloading certificates:', error);
      if (error.response?.status === 404) {
        alert('No certificates found to download.');
      } else {
        alert('Error downloading certificates. Please try again.');
      }
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return <div className="card">Loading...</div>;
  }

  return (
    <div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '1rem' }}>
          <h2>All Subcontractors</h2>
          {subcontractors.length > 0 && (
            <button 
              className="button button-success" 
              onClick={handleBulkDownload}
              disabled={downloading}
              style={{ backgroundColor: '#27ae60' }}
            >
              {downloading ? 'Downloading...' : '📥 Bulk Download Certificates'}
            </button>
          )}
        </div>
        
        {subcontractors.length === 0 ? (
          <div className="empty-state">
            <h3>No subcontractors found</h3>
            <p>Click "Create New" to add your first subcontractor.</p>
          </div>
        ) : (
          <div className="subcontractor-list">
            {subcontractors.map((sub) => {
              const status = getOverallStatus(sub.current_certificate);
              const workersStatus = getDateStatus(sub.current_certificate?.workers_comp_expiry);
              const liabilityStatus = getDateStatus(sub.current_certificate?.liability_expiry);
              const hasMissing = workersStatus === 'missing' || liabilityStatus === 'missing';
              
              return (
                <div
                  key={sub.id}
                  className="subcontractor-item"
                  onClick={() => onSubcontractorClick(sub)}
                >
                  <div className="subcontractor-info">
                    <h3>{sub.company_name}</h3>
                    <p>{sub.email}</p>
                    {sub.current_certificate ? (
                      <div className="subcontractor-dates">
                        <div className="date-item">
                          <strong>Workers Comp:</strong>{' '}
                          <span className={`date-pill ${workersStatus}`}>
                            {workersStatus === 'missing' ? 'No certificate uploaded' : formatDate(sub.current_certificate.workers_comp_expiry)}
                          </span>
                        </div>
                        <div className="date-item">
                          <strong>Liability:</strong>{' '}
                          <span className={`date-pill ${liabilityStatus}`}>
                            {liabilityStatus === 'missing' ? 'No certificate uploaded' : formatDate(sub.current_certificate.liability_expiry)}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <p className="no-certificate-message">No certificates uploaded</p>
                    )}
                  </div>
                  <div className="status-indicator">
                    <span className={`status-badge ${
                      status === 'expired' ? 'status-expired' : 
                      status === 'expiring' ? 'status-expiring' :
                      status === 'missing' ? 'status-expired' :
                      'status-normal'
                    }`}>
                      {status === 'expired' ? 'EXPIRED' : 
                       status === 'expiring' ? 'EXPIRING' : 
                       status === 'missing' ? 'MISSING CERTIFICATE' :
                       'ACTIVE'}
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

export default SubcontractorList;

