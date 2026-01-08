const express = require('express');
const router = express.Router();
const db = require('../database');

// Get all subcontractors with their certificates (best valid certificate shown)
router.get('/', async (req, res) => {
  try {
    const supabase = db.getDb();
    const today = new Date().toISOString().split('T')[0];
    
    // Fetch all subcontractors
    const { data: subcontractors, error: subError } = await supabase
      .from('subcontractors')
      .select('*')
      .order('company_name');

    if (subError) {
      console.error('Error fetching subcontractors:', subError);
      return res.status(500).json({ error: 'Failed to fetch subcontractors' });
    }

    // Fetch all certificates
    const { data: certificates, error: certError } = await supabase
      .from('certificates')
      .select('*')
      .order('uploaded_at', { ascending: false });

    if (certError) {
      console.error('Error fetching certificates:', certError);
      return res.status(500).json({ error: 'Failed to fetch certificates' });
    }

    // Group certificates by subcontractor
    const certsBySub = {};
    certificates.forEach(cert => {
      if (!certsBySub[cert.subcontractor_id]) {
        certsBySub[cert.subcontractor_id] = [];
      }
      certsBySub[cert.subcontractor_id].push(cert);
    });

    // Process each subcontractor
    const result = subcontractors.map(sub => {
      const subCerts = certsBySub[sub.id] || [];
      
      // Find best certificate (most recent valid one, or most recent if all expired)
      let bestCertificate = null;
      subCerts.forEach(cert => {
        const workersCompValid = !cert.workers_comp_expiry || cert.workers_comp_expiry >= today;
        const liabilityValid = !cert.liability_expiry || cert.liability_expiry >= today;
        const isValid = workersCompValid && liabilityValid;
        
        if (!bestCertificate) {
          bestCertificate = cert;
        } else {
          const currentBestWorkersCompValid = !bestCertificate.workers_comp_expiry || bestCertificate.workers_comp_expiry >= today;
          const currentBestLiabilityValid = !bestCertificate.liability_expiry || bestCertificate.liability_expiry >= today;
          const currentBestValid = currentBestWorkersCompValid && currentBestLiabilityValid;
          
          // Prefer valid certificates, then most recent
          if (isValid && !currentBestValid) {
            bestCertificate = cert;
          } else if (isValid === currentBestValid && new Date(cert.uploaded_at) > new Date(bestCertificate.uploaded_at)) {
            bestCertificate = cert;
          }
        }
      });

      // Aggregate dates from all certificates - find the best (most recent valid) date for each type
      let bestWorkersComp = null;
      let bestLiability = null;
      let bestWorkersCompValid = false;
      let bestLiabilityValid = false;
      
      subCerts.forEach(cert => {
        // For Workers Comp: find the most recent valid date, or most recent if all expired
        if (cert.workers_comp_expiry) {
          const isValid = cert.workers_comp_expiry >= today;
          if (!bestWorkersComp) {
            bestWorkersComp = cert.workers_comp_expiry;
            bestWorkersCompValid = isValid;
          } else {
            // Prefer valid dates over expired ones
            if (isValid && !bestWorkersCompValid) {
              bestWorkersComp = cert.workers_comp_expiry;
              bestWorkersCompValid = true;
            } else if (isValid === bestWorkersCompValid) {
              // If both valid or both expired, prefer most recent
              if (cert.workers_comp_expiry > bestWorkersComp) {
                bestWorkersComp = cert.workers_comp_expiry;
              }
            }
          }
        }
        
        // For Liability: find the most recent valid date, or most recent if all expired
        if (cert.liability_expiry) {
          const isValid = cert.liability_expiry >= today;
          if (!bestLiability) {
            bestLiability = cert.liability_expiry;
            bestLiabilityValid = isValid;
          } else {
            // Prefer valid dates over expired ones
            if (isValid && !bestLiabilityValid) {
              bestLiability = cert.liability_expiry;
              bestLiabilityValid = true;
            } else if (isValid === bestLiabilityValid) {
              // If both valid or both expired, prefer most recent
              if (cert.liability_expiry > bestLiability) {
                bestLiability = cert.liability_expiry;
              }
            }
          }
        }
      });
      
      // Create aggregated certificate object with combined dates from all certificates
      const aggregatedCertificate = bestCertificate ? {
        ...bestCertificate,
        workers_comp_expiry: bestWorkersComp || bestCertificate.workers_comp_expiry,
        liability_expiry: bestLiability || bestCertificate.liability_expiry
      } : (bestWorkersComp || bestLiability ? {
        id: null,
        file_path: null,
        file_name: 'Aggregated',
        workers_comp_expiry: bestWorkersComp,
        liability_expiry: bestLiability,
        uploaded_at: null
      } : null);
      
      return {
        id: sub.id,
        company_name: sub.company_name,
        email: sub.email,
        created_at: sub.created_at,
        certificates: subCerts.map(c => ({
          id: c.id,
          file_path: c.file_path,
          file_name: c.file_name,
          workers_comp_expiry: c.workers_comp_expiry,
          liability_expiry: c.liability_expiry,
          uploaded_at: c.uploaded_at
        })),
        current_certificate: aggregatedCertificate
      };
    });

    res.json(result);
  } catch (error) {
    console.error('Error in GET /subcontractors:', error);
    res.status(500).json({ error: 'Failed to fetch subcontractors' });
  }
});

// Get subcontractors with expiring/expired certificates
router.get('/expiring', async (req, res) => {
  try {
    const supabase = db.getDb();
    const today = new Date().toISOString().split('T')[0];
    const twoWeeksFromNow = new Date();
    twoWeeksFromNow.setDate(twoWeeksFromNow.getDate() + 14);
    const twoWeeksDate = twoWeeksFromNow.toISOString().split('T')[0];

    // Fetch all subcontractors
    const { data: subcontractors, error: subError } = await supabase
      .from('subcontractors')
      .select('*');

    if (subError) {
      console.error('Error fetching subcontractors:', subError);
      return res.status(500).json({ error: 'Failed to fetch expiring subcontractors' });
    }

    // Fetch all certificates
    const { data: certificates, error: certError } = await supabase
      .from('certificates')
      .select('*')
      .order('uploaded_at', { ascending: false });

    if (certError) {
      console.error('Error fetching certificates:', certError);
      return res.status(500).json({ error: 'Failed to fetch expiring subcontractors' });
    }

    // Group certificates by subcontractor
    const certsBySub = {};
    certificates.forEach(cert => {
      if (!certsBySub[cert.subcontractor_id]) {
        certsBySub[cert.subcontractor_id] = [];
      }
      certsBySub[cert.subcontractor_id].push(cert);
    });

    // Process each subcontractor
    const expiringSubcontractors = [];
    
    subcontractors.forEach(sub => {
      const subCerts = certsBySub[sub.id] || [];
      
      // If no certificates at all, include them (missing certificates)
      if (subCerts.length === 0) {
        expiringSubcontractors.push({
          id: sub.id,
          company_name: sub.company_name,
          email: sub.email,
          workers_comp_expiry: null,
          liability_expiry: null,
          status: 'expired' // Missing certificates = expired
        });
        return;
      }

      // Use the same aggregation logic as the main endpoint - find best (most recent valid) dates
      let bestWorkersComp = null;
      let bestLiability = null;
      let bestWorkersCompValid = false;
      let bestLiabilityValid = false;

      subCerts.forEach(cert => {
        // For Workers Comp: find the most recent valid date, or most recent if all expired
        if (cert.workers_comp_expiry) {
          const isValid = cert.workers_comp_expiry >= today;
          if (!bestWorkersComp) {
            bestWorkersComp = cert.workers_comp_expiry;
            bestWorkersCompValid = isValid;
          } else {
            // Prefer valid dates over expired ones
            if (isValid && !bestWorkersCompValid) {
              bestWorkersComp = cert.workers_comp_expiry;
              bestWorkersCompValid = true;
            } else if (isValid === bestWorkersCompValid) {
              // If both valid or both expired, prefer most recent
              if (cert.workers_comp_expiry > bestWorkersComp) {
                bestWorkersComp = cert.workers_comp_expiry;
              }
            }
          }
        }

        // For Liability: find the most recent valid date, or most recent if all expired
        if (cert.liability_expiry) {
          const isValid = cert.liability_expiry >= today;
          if (!bestLiability) {
            bestLiability = cert.liability_expiry;
            bestLiabilityValid = isValid;
          } else {
            // Prefer valid dates over expired ones
            if (isValid && !bestLiabilityValid) {
              bestLiability = cert.liability_expiry;
              bestLiabilityValid = true;
            } else if (isValid === bestLiabilityValid) {
              // If both valid or both expired, prefer most recent
              if (cert.liability_expiry > bestLiability) {
                bestLiability = cert.liability_expiry;
              }
            }
          }
        }
      });

      // Check if at least ONE certificate type is missing, expired, or expiring
      const workersCompMissing = !bestWorkersComp;
      const liabilityMissing = !bestLiability;
      const workersCompExpired = bestWorkersComp && bestWorkersComp < today;
      const liabilityExpired = bestLiability && bestLiability < today;
      const workersCompExpiring = bestWorkersComp && bestWorkersComp <= twoWeeksDate && bestWorkersComp >= today;
      const liabilityExpiring = bestLiability && bestLiability <= twoWeeksDate && bestLiability >= today;

      // Include if missing, expired, or expiring
      if (workersCompMissing || liabilityMissing || workersCompExpired || liabilityExpired || workersCompExpiring || liabilityExpiring) {
        let status = 'expiring';
        if (workersCompExpired || liabilityExpired || workersCompMissing || liabilityMissing) {
          status = 'expired';
        }

        expiringSubcontractors.push({
          id: sub.id,
          company_name: sub.company_name,
          email: sub.email,
          workers_comp_expiry: bestWorkersComp || null,
          liability_expiry: bestLiability || null,
          status
        });
      }
    });

    // Sort by earliest expiry date
    expiringSubcontractors.sort((a, b) => {
      const aDate = a.workers_comp_expiry && a.liability_expiry 
        ? (a.workers_comp_expiry < a.liability_expiry ? a.workers_comp_expiry : a.liability_expiry)
        : (a.workers_comp_expiry || a.liability_expiry);
      const bDate = b.workers_comp_expiry && b.liability_expiry 
        ? (b.workers_comp_expiry < b.liability_expiry ? b.workers_comp_expiry : b.liability_expiry)
        : (b.workers_comp_expiry || b.liability_expiry);
      return aDate < bDate ? -1 : 1;
    });

    res.json(expiringSubcontractors);
  } catch (error) {
    console.error('Error in GET /subcontractors/expiring:', error);
    res.status(500).json({ error: 'Failed to fetch expiring subcontractors' });
  }
});

// Get single subcontractor with all certificates
router.get('/:id', async (req, res) => {
  try {
    const supabase = db.getDb();
    const subcontractorId = parseInt(req.params.id);

    // Fetch subcontractor
    const { data: subcontractor, error: subError } = await supabase
      .from('subcontractors')
      .select('*')
      .eq('id', subcontractorId)
      .single();

    if (subError || !subcontractor) {
      return res.status(404).json({ error: 'Subcontractor not found' });
    }

    // Fetch certificates
    const { data: certificates, error: certError } = await supabase
      .from('certificates')
      .select('*')
      .eq('subcontractor_id', subcontractorId)
      .order('uploaded_at', { ascending: false });

    if (certError) {
      console.error('Error fetching certificates:', certError);
      return res.status(500).json({ error: 'Failed to fetch subcontractor' });
    }

    res.json({
      id: subcontractor.id,
      company_name: subcontractor.company_name,
      email: subcontractor.email,
      created_at: subcontractor.created_at,
      certificates: certificates.map(cert => ({
        id: cert.id,
        file_path: cert.file_path,
        file_name: cert.file_name,
        workers_comp_expiry: cert.workers_comp_expiry,
        liability_expiry: cert.liability_expiry,
        uploaded_at: cert.uploaded_at,
        is_current: cert.is_current
      }))
    });
  } catch (error) {
    console.error('Error in GET /subcontractors/:id:', error);
    res.status(500).json({ error: 'Failed to fetch subcontractor' });
  }
});

// Create new subcontractor
router.post('/', async (req, res) => {
  try {
    const supabase = db.getDb();
    const { company_name, email } = req.body;

    if (!company_name || !email) {
      return res.status(400).json({ error: 'Company name and email are required' });
    }

    const { data, error } = await supabase
      .from('subcontractors')
      .insert([{ company_name, email }])
      .select()
      .single();

    if (error) {
      console.error('Error creating subcontractor:', error);
      return res.status(500).json({ 
        error: 'Failed to create subcontractor',
        details: error.message,
        code: error.code,
        hint: error.hint
      });
    }

    res.status(201).json({
      id: data.id,
      company_name: data.company_name,
      email: data.email,
      message: 'Subcontractor created successfully'
    });
  } catch (error) {
    console.error('Error in POST /subcontractors:', error);
    res.status(500).json({ 
      error: 'Failed to create subcontractor',
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Update subcontractor
router.put('/:id', async (req, res) => {
  try {
    const supabase = db.getDb();
    const subcontractorId = parseInt(req.params.id);
    const { company_name, email } = req.body;

    if (!company_name || !email) {
      return res.status(400).json({ error: 'Company name and email are required' });
    }

    const { data, error } = await supabase
      .from('subcontractors')
      .update({ company_name, email })
      .eq('id', subcontractorId)
      .select()
      .single();

    if (error) {
      console.error('Error updating subcontractor:', error);
      return res.status(500).json({ error: 'Failed to update subcontractor' });
    }

    if (!data) {
      return res.status(404).json({ error: 'Subcontractor not found' });
    }

    res.json({
      id: data.id,
      company_name: data.company_name,
      email: data.email,
      message: 'Subcontractor updated successfully'
    });
  } catch (error) {
    console.error('Error in PUT /subcontractors/:id:', error);
    res.status(500).json({ error: 'Failed to update subcontractor' });
  }
});

// Delete subcontractor
router.delete('/:id', async (req, res) => {
  try {
    const supabase = db.getDb();
    const subcontractorId = parseInt(req.params.id);

    const { error } = await supabase
      .from('subcontractors')
      .delete()
      .eq('id', subcontractorId);

    if (error) {
      console.error('Error deleting subcontractor:', error);
      return res.status(500).json({ error: 'Failed to delete subcontractor' });
    }

    res.json({ message: 'Subcontractor deleted successfully' });
  } catch (error) {
    console.error('Error in DELETE /subcontractors/:id:', error);
    res.status(500).json({ error: 'Failed to delete subcontractor' });
  }
});

module.exports = router;
