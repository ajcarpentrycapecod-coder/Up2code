import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import './SubcontractorDetail.css';

const SubcontractorDetail = ({ subcontractorId, autoOpenUpload, onUploadFlowHandled, onBack, onSaveDates }) => {
  const [subcontractor, setSubcontractor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [savingDates, setSavingDates] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [dateForm, setDateForm] = useState({
    workers_comp_expiry: '',
    liability_expiry: ''
  });
  const [currentCertificate, setCurrentCertificate] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    company_name: '',
    email: ''
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchSubcontractor();
  }, [subcontractorId]);

  useEffect(() => {
    if (autoOpenUpload && !loading && subcontractor) {
      // Delay to ensure component is fully rendered and file input is available
      const timer = setTimeout(() => {
        if (fileInputRef.current) {
          try {
            fileInputRef.current.click();
            // Reset the flag after triggering
            if (onUploadFlowHandled) {
              onUploadFlowHandled();
            }
          } catch (error) {
            console.error('Error opening file picker:', error);
          }
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [autoOpenUpload, loading, subcontractor, onUploadFlowHandled]);

  const fetchSubcontractor = async () => {
    try {
      const response = await axios.get(`/api/subcontractors/${subcontractorId}`);
      setSubcontractor(response.data);
      
      // If we have a current certificate selected, try to keep it selected
      // Otherwise, set the first certificate (most recent) as current
      let currentCert = null;
      if (currentCertificate && response.data.certificates) {
        // Try to find the same certificate by ID
        currentCert = response.data.certificates.find(c => c.id === currentCertificate.id);
      }
      
      // If not found or no current certificate, use the first one (most recent)
      if (!currentCert && response.data.certificates && response.data.certificates.length > 0) {
        currentCert = response.data.certificates[0];
      }
      
      setCurrentCertificate(currentCert);
      
      // Always update the date form to match the current certificate
      if (currentCert) {
        setDateForm({
          workers_comp_expiry: currentCert.workers_comp_expiry || '',
          liability_expiry: currentCert.liability_expiry || ''
        });
      } else {
        // No certificates, clear the form
        setDateForm({
          workers_comp_expiry: '',
          liability_expiry: ''
        });
      }
      
      // Set edit form with current values
      setEditForm({
        company_name: response.data.company_name,
        email: response.data.email
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching subcontractor:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      handleFileUpload(file);
    }
  };

  const handleFileUpload = async (fileOverride) => {
    const fileToUpload = fileOverride || selectedFile;
    if (!fileToUpload) {
      alert('Please select a file first');
      return;
    }

    const formData = new FormData();
    formData.append('certificate', fileToUpload);
    formData.append('subcontractor_id', subcontractorId);

    setUploading(true);
    try {
      const response = await axios.post('/api/certificates/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      
      const newCertificateId = response.data.id;
      
      // Get dates from response (these are the extracted dates)
      console.log('📥 Full response from server:', JSON.stringify(response.data, null, 2));
      console.log('📥 Response data keys:', Object.keys(response.data));
      console.log('📥 workers_comp_expiry value:', response.data.workers_comp_expiry, 'type:', typeof response.data.workers_comp_expiry);
      console.log('📥 liability_expiry value:', response.data.liability_expiry, 'type:', typeof response.data.liability_expiry);
      console.log('📥 dates_extracted flag:', response.data.dates_extracted);
      
      let extractedDates = {
        workers_comp_expiry: response.data.workers_comp_expiry || null,
        liability_expiry: response.data.liability_expiry || null
      };
      
      // Check if dates were actually extracted (not null/empty)
      const hasWorkersComp = extractedDates.workers_comp_expiry && 
                             extractedDates.workers_comp_expiry !== 'null' && 
                             extractedDates.workers_comp_expiry !== '' &&
                             extractedDates.workers_comp_expiry !== null;
      const hasLiability = extractedDates.liability_expiry && 
                          extractedDates.liability_expiry !== 'null' && 
                          extractedDates.liability_expiry !== '' &&
                          extractedDates.liability_expiry !== null;
      const datesExtracted = hasWorkersComp || hasLiability;
      
      console.log('📅 Raw dates from server:', {
        workers_comp: extractedDates.workers_comp_expiry,
        liability: extractedDates.liability_expiry,
        hasWorkersComp,
        hasLiability,
        datesExtracted
      });
      
      // Format dates for date input fields (YYYY-MM-DD format)
      const formatDateForInput = (dateStr) => {
        if (!dateStr || dateStr === 'null' || dateStr === null) return '';
        
        // If already in YYYY-MM-DD format, return as is
        if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
          return dateStr;
        }
        
        // Try to parse and format
        try {
          // Handle MM/DD/YYYY format
          if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dateStr)) {
            const parts = dateStr.split('/');
            const month = parts[0].padStart(2, '0');
            const day = parts[1].padStart(2, '0');
            const year = parts[2];
            return `${year}-${month}-${day}`;
          }
          
          const date = new Date(dateStr);
          if (!isNaN(date.getTime())) {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
          }
        } catch (e) {
          console.error('Error formatting date:', dateStr, e);
        }
        return '';
      };
      
      extractedDates = {
        workers_comp_expiry: formatDateForInput(extractedDates.workers_comp_expiry),
        liability_expiry: formatDateForInput(extractedDates.liability_expiry)
      };
      
      console.log('✅ Formatted extracted dates:', extractedDates);
      console.log('✅ Dates extracted flag:', datesExtracted);
      
      // Fetch updated subcontractor data and keep reference
      const updatedData = await fetchSubcontractor();
      
      // Set the newly uploaded certificate as current
      if (updatedData) {
        const newCert = updatedData.certificates.find(c => c.id === newCertificateId);
        if (newCert) {
          setCurrentCertificate(newCert);
          // Pre-populate date form with extracted dates from response (not from DB fetch)
          setDateForm({
            workers_comp_expiry: extractedDates.workers_comp_expiry || '',
            liability_expiry: extractedDates.liability_expiry || ''
          });
          
          // Show success message if dates were extracted
          if (datesExtracted) {
            const extractedCount = (extractedDates.workers_comp_expiry ? 1 : 0) + 
                                   (extractedDates.liability_expiry ? 1 : 0);
            setSuccessMessage(
              `Certificate uploaded successfully! ${extractedCount} expiration date${extractedCount > 1 ? 's' : ''} automatically extracted. Please review and save if correct.`
            );
            setTimeout(() => setSuccessMessage(''), 5000);
          } else {
            setSuccessMessage('Certificate uploaded successfully! Please enter expiration dates.');
            setTimeout(() => setSuccessMessage(''), 3000);
          }
        }
      }
      
      setSelectedFile(null);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Error uploading certificate:', error);
      alert(error.response?.data?.error || 'Failed to upload certificate');
    } finally {
      setUploading(false);
    }
  };

  const handleDateChange = (e) => {
    setDateForm({
      ...dateForm,
      [e.target.name]: e.target.value
    });
  };

  const handleSaveDates = async () => {
    if (!currentCertificate) {
      alert('Please upload a certificate first');
      return;
    }

    // At least one date should be provided
    if (!dateForm.workers_comp_expiry && !dateForm.liability_expiry) {
      alert('Please enter at least one expiration date');
      return;
    }

    setSavingDates(true);
    try {
      // Save the current certificate ID before updating
      const certificateIdToUpdate = currentCertificate.id;
      
      await axios.put(`/api/certificates/${certificateIdToUpdate}`, dateForm);
      
      // Refresh the subcontractor data
      const response = await axios.get(`/api/subcontractors/${subcontractorId}`);
      setSubcontractor(response.data);
      
      // Find and set the updated certificate as current
      const updatedCert = response.data.certificates.find(c => c.id === certificateIdToUpdate);
      if (updatedCert) {
        setCurrentCertificate(updatedCert);
        // Update the form with the saved dates
        setDateForm({
          workers_comp_expiry: updatedCert.workers_comp_expiry || '',
          liability_expiry: updatedCert.liability_expiry || ''
        });
      }
      
      // Show success message
      setSuccessMessage('Certificate saved successfully');
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSuccessMessage('');
      }, 3000);
      
      // Stay on the subcontractor detail page - no navigation needed
    } catch (error) {
      console.error('Error saving dates:', error);
      alert(error.response?.data?.error || 'Failed to save dates');
    } finally {
      setSavingDates(false);
    }
  };

  const getFileUrl = (filePath) => {
    if (!filePath) return null;
    // If it's already a full URL, return it
    if (filePath.startsWith('http')) return filePath;
    // Otherwise, construct the URL
    return `http://localhost:5000${filePath}`;
  };

  const isImage = (fileName) => {
    if (!fileName) return false;
    const ext = fileName.toLowerCase().split('.').pop();
    return ['jpg', 'jpeg', 'png', 'gif'].includes(ext);
  };

  const handleEdit = () => {
    setIsEditing(true);
  };

  const handleEditCancel = () => {
    setIsEditing(false);
    setEditForm({
      company_name: subcontractor.company_name,
      email: subcontractor.email
    });
  };

  const handleEditChange = (e) => {
    setEditForm({
      ...editForm,
      [e.target.name]: e.target.value
    });
  };

  const handleEditSave = async () => {
    if (!editForm.company_name.trim() || !editForm.email.trim()) {
      alert('Please fill in all fields');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(editForm.email)) {
      alert('Please enter a valid email address');
      return;
    }

    setSaving(true);
    try {
      await axios.put(`/api/subcontractors/${subcontractorId}`, editForm);
      await fetchSubcontractor();
      setIsEditing(false);
      alert('Subcontractor updated successfully!');
    } catch (error) {
      console.error('Error updating subcontractor:', error);
      alert(error.response?.data?.error || 'Failed to update subcontractor');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Are you sure you want to delete ${subcontractor.company_name}? This will also delete all associated certificates. This action cannot be undone.`)) {
      return;
    }

    setDeleting(true);
    try {
      await axios.delete(`/api/subcontractors/${subcontractorId}`);
      alert('Subcontractor deleted successfully!');
      onBack(); // Go back to list after deletion
    } catch (error) {
      console.error('Error deleting subcontractor:', error);
      alert(error.response?.data?.error || 'Failed to delete subcontractor');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <div className="card">Loading...</div>;
  }

  if (!subcontractor) {
    return <div className="card">Subcontractor not found</div>;
  }

  return (
    <div>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2>{subcontractor.company_name}</h2>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button className="button" onClick={handleEdit} disabled={isEditing}>
              Edit
            </button>
            <button className="button button-danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete'}
            </button>
            <button className="button button-secondary" onClick={onBack}>
              ← Back to List
            </button>
          </div>
        </div>
        
        {isEditing ? (
          <div className="edit-form" style={{ marginTop: '1rem' }}>
            <div className="input-group">
              <label htmlFor="edit_company_name">Company Name *</label>
              <input
                type="text"
                id="edit_company_name"
                name="company_name"
                value={editForm.company_name}
                onChange={handleEditChange}
                placeholder="Enter company name"
                required
              />
            </div>

            <div className="input-group">
              <label htmlFor="edit_email">Email Address *</label>
              <input
                type="email"
                id="edit_email"
                name="email"
                value={editForm.email}
                onChange={handleEditChange}
                placeholder="Enter email address"
                required
              />
            </div>

            <div className="actions">
              <button className="button button-success" onClick={handleEditSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
              <button className="button button-secondary" onClick={handleEditCancel} disabled={saving}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <div className="subcontractor-details">
            <p><strong>Email:</strong> {subcontractor.email}</p>
            <p><strong>Created:</strong> {new Date(subcontractor.created_at).toLocaleDateString()}</p>
          </div>
        )}
      </div>

      <div className="card">
        <h2>Certificates</h2>
        
        {successMessage && (
          <div style={{
            backgroundColor: '#d4edda',
            color: '#155724',
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            marginBottom: '1rem',
            border: '1px solid #c3e6cb',
            fontWeight: '500'
          }}>
            {successMessage}
          </div>
        )}
        
        {!subcontractor.certificates || subcontractor.certificates.length === 0 ? (
          <div className="empty-state">
            <p>No certificates uploaded yet. Please upload a certificate below.</p>
          </div>
        ) : (
          <>
            {subcontractor.certificates.length > 1 && (
              <div style={{ marginBottom: '1rem' }}>
                <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: '500' }}>
                  Select Certificate to View/Edit:
                </label>
                <select
                  value={currentCertificate?.id || ''}
                  onChange={(e) => {
                    const cert = subcontractor.certificates.find(c => c.id === parseInt(e.target.value));
                    setCurrentCertificate(cert);
                    if (cert) {
                      setDateForm({
                        workers_comp_expiry: cert.workers_comp_expiry || '',
                        liability_expiry: cert.liability_expiry || ''
                      });
                    }
                  }}
                  style={{
                    width: '100%',
                    padding: '0.75rem',
                    border: '2px solid #e0e0e0',
                    borderRadius: '8px',
                    fontSize: '1rem'
                  }}
                >
                  {subcontractor.certificates.map((cert, index) => (
                    <option key={cert.id} value={cert.id}>
                      {cert.file_name} - Uploaded: {new Date(cert.uploaded_at).toLocaleDateString()}
                    </option>
                  ))}
                </select>
              </div>
            )}
            
            {currentCertificate && (
              <div className="certificate-view">
                <div className="certificate-preview">
                  {currentCertificate.file_path ? (
                    isImage(currentCertificate.file_name) ? (
                      <img 
                        src={getFileUrl(currentCertificate.file_path)} 
                        alt="Certificate preview"
                        onError={(e) => {
                          e.target.style.display = 'none';
                          e.target.parentElement.innerHTML = '<p>Unable to display certificate</p>';
                        }}
                      />
                    ) : (
                      <iframe 
                        src={getFileUrl(currentCertificate.file_path)} 
                        title="Certificate preview"
                        style={{ width: '100%', height: '80vh', minHeight: '600px', border: 'none' }}
                      />
                    )
                  ) : (
                    <p>No certificate file available</p>
                  )}
                </div>
                
                <div className="certificate-form">
                  <div className="input-group">
                    <label htmlFor="liability_expiry">Liability Expiry Date</label>
                    <input
                      type="date"
                      id="liability_expiry"
                      name="liability_expiry"
                      value={dateForm.liability_expiry}
                      onChange={handleDateChange}
                    />
                  </div>

                  <div className="input-group">
                    <label htmlFor="workers_comp_expiry">Workers Comp Expiry Date</label>
                    <input
                      type="date"
                      id="workers_comp_expiry"
                      name="workers_comp_expiry"
                      value={dateForm.workers_comp_expiry}
                      onChange={handleDateChange}
                    />
                  </div>
                  
                  <p style={{ fontSize: '0.875rem', color: '#666', marginTop: '-1rem', marginBottom: '1rem' }}>
                    Note: At least one expiration date is required. You can add the other date later by uploading another certificate.
                  </p>

                  <button 
                    className="button button-success" 
                    onClick={handleSaveDates}
                    disabled={savingDates}
                  >
                    {savingDates ? 'Saving...' : 'Save Dates'}
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      <div className="card">
        <h2>Upload New Certificate</h2>
        <p style={{ marginBottom: '1rem', color: '#666' }}>
          Upload a new certificate (PDF or image). You can upload multiple certificates per subcontractor.
        </p>
        
        <div className="file-upload-area" onClick={() => fileInputRef.current?.click()}>
          <div className="upload-icon">📄</div>
          <p>
            {selectedFile ? selectedFile.name : 'Click to select a file'}
          </p>
          <p style={{ fontSize: '0.875rem', color: '#999', marginTop: '0.5rem' }}>
            PDF, JPG, PNG (Max 10MB)
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={handleFileChange}
          />
        </div>

        {uploading && (
          <div style={{ marginTop: '1rem', textAlign: 'center', color: '#666' }}>
            <p>Uploading certificate...</p>
          </div>
        )}
      </div>

    </div>
  );
};

export default SubcontractorDetail;

