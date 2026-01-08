import React, { useState } from 'react';
import axios from 'axios';
import './CreateSubcontractor.css';

const CreateSubcontractor = ({ onSuccess, onCancel }) => {
  const [formData, setFormData] = useState({
    company_name: '',
    email: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.company_name.trim() || !formData.email.trim()) {
      setError('Please fill in all fields');
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post('/api/subcontractors', formData);
      // Pass the new subcontractor ID to onSuccess
      onSuccess(response.data.id);
    } catch (error) {
      console.error('Error creating subcontractor:', error);
      setError(error.response?.data?.error || 'Failed to create subcontractor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card">
      <h2>Create New Subcontractor</h2>
      
      <form onSubmit={handleSubmit}>
        <div className="input-group">
          <label htmlFor="company_name">Company Name *</label>
          <input
            type="text"
            id="company_name"
            name="company_name"
            value={formData.company_name}
            onChange={handleChange}
            placeholder="Enter company name"
            required
          />
        </div>

        <div className="input-group">
          <label htmlFor="email">Email Address *</label>
          <input
            type="email"
            id="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Enter email address"
            required
          />
        </div>

        {error && (
          <div className="error-message" style={{ color: '#dc3545', marginBottom: '1rem' }}>
            {error}
          </div>
        )}

        <div className="actions">
          <button type="submit" className="button" disabled={loading}>
            {loading ? 'Creating...' : 'Create Subcontractor'}
          </button>
          <button type="button" className="button button-secondary" onClick={onCancel}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateSubcontractor;

