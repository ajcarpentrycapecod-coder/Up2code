const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const db = require('../database');
const archiver = require('archiver');
const https = require('https');
const http = require('http');
const { extractTextFromPDF } = require('../services/pdfExtractor');
const { extractDatesFromText, extractDatesFromImage } = require('../services/geminiService');

// Configure multer for memory storage (we'll upload directly to Supabase)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only PDF and image files are allowed'));
    }
  }
});

// Helper function to download file from URL
const downloadFile = (url) => {
  return new Promise((resolve, reject) => {
    const protocol = url.startsWith('https') ? https : http;
    protocol.get(url, (response) => {
      if (response.statusCode !== 200) {
        reject(new Error(`Failed to download: ${response.statusCode}`));
        return;
      }
      const chunks = [];
      response.on('data', (chunk) => chunks.push(chunk));
      response.on('end', () => resolve(Buffer.concat(chunks)));
      response.on('error', reject);
    }).on('error', reject);
  });
};

// Bulk download current certificates
router.get('/bulk-download', async (req, res) => {
  try {
    const supabase = db.getDb();
    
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

    // Determine which certificates to download for each subcontractor
    const filesToDownload = [];
    
    subcontractors.forEach(sub => {
      const subCerts = certsBySub[sub.subcontractor_id] || [];
      if (subCerts.length === 0) return; // Skip if no certificates

      // Find the most recent certificate with workers_comp_expiry
      let workersCompCert = null;
      let liabilityCert = null;
      
      subCerts.forEach(cert => {
        if (cert.workers_comp_expiry && (!workersCompCert || new Date(cert.uploaded_at) > new Date(workersCompCert.uploaded_at))) {
          workersCompCert = cert;
        }
        if (cert.liability_expiry && (!liabilityCert || new Date(cert.uploaded_at) > new Date(liabilityCert.uploaded_at))) {
          liabilityCert = cert;
        }
      });

      // If both dates are in the same certificate, download that one
      if (workersCompCert && liabilityCert && workersCompCert.id === liabilityCert.id) {
        filesToDownload.push({
          subcontractor: sub,
          certificate: workersCompCert,
          type: 'combined'
        });
      } else {
        // Download separate certificates if they exist
        if (workersCompCert) {
          filesToDownload.push({
            subcontractor: sub,
            certificate: workersCompCert,
            type: 'workers_comp'
          });
        }
        if (liabilityCert && (!workersCompCert || liabilityCert.id !== workersCompCert.id)) {
          filesToDownload.push({
            subcontractor: sub,
            certificate: liabilityCert,
            type: 'liability'
          });
        }
      }
    });

    if (filesToDownload.length === 0) {
      return res.status(404).json({ error: 'No certificates found to download' });
    }

    // Set headers for ZIP download
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="certificates-${new Date().toISOString().split('T')[0]}.zip"`);

    // Create ZIP archive
    const archive = archiver('zip', { zlib: { level: 9 } });
    archive.pipe(res);

    // Download and add files to ZIP
    for (const fileInfo of filesToDownload) {
      try {
        const { subcontractor, certificate, type } = fileInfo;
        const fileBuffer = await downloadFile(certificate.file_path);
        
        // Sanitize company name for filename
        const sanitizedName = subcontractor.company_name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
        const fileExt = path.extname(certificate.file_name) || '.pdf';
        
        let fileName;
        if (type === 'combined') {
          fileName = `${sanitizedName}_certificate${fileExt}`;
        } else if (type === 'workers_comp') {
          fileName = `${sanitizedName}_workers_comp${fileExt}`;
        } else {
          fileName = `${sanitizedName}_liability${fileExt}`;
        }
        
        archive.append(fileBuffer, { name: fileName });
      } catch (error) {
        console.error(`Error downloading file for ${fileInfo.subcontractor.company_name}:`, error.message);
        // Continue with other files even if one fails
      }
    }

    // Finalize the archive
    await archive.finalize();

  } catch (error) {
    console.error('Error in bulk download:', error);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to create bulk download' });
    }
  }
});

// Upload certificate to Supabase Storage
router.post('/upload', upload.single('certificate'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  const { subcontractor_id } = req.body;
  
  if (!subcontractor_id) {
    return res.status(400).json({ error: 'Subcontractor ID is required' });
  }

  try {
    const supabase = db.getDb();
    
    // Generate unique filename
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(req.file.originalname);
    const fileName = `cert-${uniqueSuffix}${ext}`;
    const filePath = `${subcontractor_id}/${fileName}`;

    // Upload file to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('certificates')
      .upload(filePath, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: false
      });

    if (uploadError) {
      console.error('Error uploading to Supabase Storage:', uploadError);
      return res.status(500).json({ error: 'Failed to upload certificate file' });
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('certificates')
      .getPublicUrl(filePath);

    // Reload .env to ensure we have the latest API key
    const envPath = require('path').join(__dirname, '..', '.env');
    require('dotenv').config({ path: envPath, override: true });
    
    // Extract dates using Gemini (works for both PDFs and images)
    let extractedDates = { workers_comp_expiry: null, liability_expiry: null };
    
    const isPDF = req.file.mimetype === 'application/pdf' || path.extname(req.file.originalname).toLowerCase() === '.pdf';
    const isImage = ['image/jpeg', 'image/jpg', 'image/png'].includes(req.file.mimetype) || 
                    ['.jpg', '.jpeg', '.png'].includes(path.extname(req.file.originalname).toLowerCase());
    
    const hasApiKey = !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0;
    
    console.log('📤 File upload detected:', {
      filename: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      isPDF,
      isImage,
      hasApiKey: hasApiKey,
      apiKeyLength: hasApiKey ? process.env.GEMINI_API_KEY.length : 0
    });
    
    if (!hasApiKey) {
      console.warn('⚠️ GEMINI_API_KEY not configured. Date extraction will be skipped.');
      console.warn('   Please configure the API key in Settings or add it to server/.env file');
    }
    
    if (hasApiKey) {
      if (isPDF) {
        try {
          console.log('📄 Extracting text from PDF and analyzing with Gemini...');
          const pdfText = await extractTextFromPDF(req.file.buffer);
          
          if (pdfText && pdfText.trim().length > 0) {
            console.log(`📝 Extracted ${pdfText.length} characters from PDF`);
            console.log('📄 First 500 chars of PDF text:', pdfText.substring(0, 500));
            extractedDates = await extractDatesFromText(pdfText);
            console.log('✅ Extracted dates from PDF:', JSON.stringify(extractedDates, null, 2));
            console.log('✅ Workers Comp:', extractedDates.workers_comp_expiry, 'Type:', typeof extractedDates.workers_comp_expiry);
            console.log('✅ Liability:', extractedDates.liability_expiry, 'Type:', typeof extractedDates.liability_expiry);
            
            if (extractedDates.workers_comp_expiry || extractedDates.liability_expiry) {
              console.log('✅ Successfully extracted at least one date from the document');
            } else {
              console.warn('⚠️ No dates were extracted from the PDF. User will need to enter dates manually.');
              console.warn('   This could mean:');
              console.warn('   1. The Gemini API did not find dates in the document');
              console.warn('   2. The dates are in a format the AI cannot recognize');
              console.warn('   3. There was an error in the extraction process');
            }
          } else {
            console.warn('⚠️ No text extracted from PDF. The PDF might be image-based or corrupted.');
          }
        } catch (error) {
          console.error('❌ Error extracting dates from PDF:', error.message);
          console.error('   Stack:', error.stack);
          // Continue with upload even if date extraction fails
          // User can manually enter dates later
        }
      } else if (isImage) {
        try {
          console.log('🖼️ Analyzing image with Gemini Vision API...');
          console.log(`📸 Image size: ${req.file.size} bytes, MIME type: ${req.file.mimetype}`);
          extractedDates = await extractDatesFromImage(req.file.buffer, req.file.mimetype);
          console.log('✅ Extracted dates from image:', extractedDates);
          
          if (extractedDates.workers_comp_expiry || extractedDates.liability_expiry) {
            console.log('✅ Successfully extracted at least one date from the image');
          } else {
            console.warn('⚠️ No dates were extracted from the image. User will need to enter dates manually.');
          }
        } catch (error) {
          console.error('❌ Error extracting dates from image:', error.message);
          console.error('   Stack:', error.stack);
          // Continue with upload even if date extraction fails
          // User can manually enter dates later
        }
      } else {
        console.log('ℹ️ File type not supported for automatic extraction:', req.file.mimetype);
      }
    } else {
      console.log('ℹ️ Skipping date extraction - API key not configured');
    }

    // Insert certificate record into database with extracted dates
    const { data: certificate, error: dbError } = await supabase
      .from('certificates')
      .insert([{
        subcontractor_id: parseInt(subcontractor_id),
        file_path: publicUrl, // Store the public URL
        file_name: req.file.originalname,
        workers_comp_expiry: extractedDates.workers_comp_expiry,
        liability_expiry: extractedDates.liability_expiry,
        is_current: true
      }])
      .select()
      .single();

    if (dbError) {
      // If database insert fails, try to delete the uploaded file
      await supabase.storage.from('certificates').remove([filePath]);
      console.error('Error saving certificate:', dbError);
      return res.status(500).json({ error: 'Failed to save certificate' });
    }

    // Determine if dates were successfully extracted
    const hasExtractedDates = !!(extractedDates.workers_comp_expiry || extractedDates.liability_expiry);
    
    console.log('📤 Sending response to client:');
    console.log('   workers_comp_expiry:', certificate.workers_comp_expiry);
    console.log('   liability_expiry:', certificate.liability_expiry);
    console.log('   dates_extracted:', hasExtractedDates);
    
    res.status(201).json({
      id: certificate.id,
      subcontractor_id: certificate.subcontractor_id,
      file_path: certificate.file_path,
      file_name: certificate.file_name,
      workers_comp_expiry: certificate.workers_comp_expiry,
      liability_expiry: certificate.liability_expiry,
      dates_extracted: hasExtractedDates,
      message: 'Certificate uploaded successfully' + 
        (hasExtractedDates 
          ? ' (dates automatically extracted)' 
          : '')
    });
  } catch (error) {
    console.error('Error in POST /certificates/upload:', error);
    res.status(500).json({ error: 'Failed to upload certificate' });
  }
});

// Update certificate dates
router.put('/:id', async (req, res) => {
  try {
    const supabase = db.getDb();
    const certificateId = parseInt(req.params.id);
    const { workers_comp_expiry, liability_expiry } = req.body;

    // At least one date should be provided
    if (!workers_comp_expiry && !liability_expiry) {
      return res.status(400).json({ error: 'At least one expiration date is required' });
    }

    const { data, error } = await supabase
      .from('certificates')
      .update({
        workers_comp_expiry: workers_comp_expiry || null,
        liability_expiry: liability_expiry || null
      })
      .eq('id', certificateId)
      .select()
      .single();

    if (error) {
      console.error('Error updating certificate:', error);
      return res.status(500).json({ error: 'Failed to update certificate' });
    }

    if (!data) {
      return res.status(404).json({ error: 'Certificate not found' });
    }

    res.json({
      id: data.id,
      workers_comp_expiry: data.workers_comp_expiry,
      liability_expiry: data.liability_expiry,
      message: 'Certificate dates updated successfully'
    });
  } catch (error) {
    console.error('Error in PUT /certificates/:id:', error);
    res.status(500).json({ error: 'Failed to update certificate' });
  }
});

// Get certificate file URL (redirects to Supabase Storage URL)
router.get('/:id/file', async (req, res) => {
  try {
    const supabase = db.getDb();
    const certificateId = parseInt(req.params.id);

    const { data: certificate, error } = await supabase
      .from('certificates')
      .select('file_path, file_name')
      .eq('id', certificateId)
      .single();

    if (error || !certificate) {
      return res.status(404).json({ error: 'Certificate not found' });
    }

    // Redirect to the Supabase Storage URL
    res.redirect(certificate.file_path);
  } catch (error) {
    console.error('Error in GET /certificates/:id/file:', error);
    res.status(500).json({ error: 'Failed to fetch certificate' });
  }
});

// Delete certificate
router.delete('/:id', async (req, res) => {
  try {
    const supabase = db.getDb();
    const certificateId = parseInt(req.params.id);

    // Get certificate info before deleting
    const { data: certificate, error: fetchError } = await supabase
      .from('certificates')
      .select('file_path')
      .eq('id', certificateId)
      .single();

    if (fetchError || !certificate) {
      return res.status(404).json({ error: 'Certificate not found' });
    }

    // Extract file path from URL for deletion
    // Supabase Storage URLs are like: https://[project].supabase.co/storage/v1/object/public/certificates/[path]
    const urlParts = certificate.file_path.split('/certificates/');
    if (urlParts.length > 1) {
      const filePath = urlParts[1];
      // Try to delete from storage (ignore errors if file doesn't exist)
      await supabase.storage.from('certificates').remove([filePath]);
    }

    // Delete from database
    const { error: deleteError } = await supabase
      .from('certificates')
      .delete()
      .eq('id', certificateId);

    if (deleteError) {
      console.error('Error deleting certificate:', deleteError);
      return res.status(500).json({ error: 'Failed to delete certificate' });
    }

    res.json({ message: 'Certificate deleted successfully' });
  } catch (error) {
    console.error('Error in DELETE /certificates/:id:', error);
    res.status(500).json({ error: 'Failed to delete certificate' });
  }
});

module.exports = router;
