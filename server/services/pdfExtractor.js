const fs = require('fs');

/**
 * Extract text content from a PDF buffer
 * @param {Buffer} pdfBuffer - The PDF file as a buffer
 * @returns {Promise<string>} - The extracted text content
 */
async function extractTextFromPDF(pdfBuffer) {
  try {
    console.log('📄 Attempting to extract text from PDF. Buffer size:', pdfBuffer.length, 'bytes');
    
    // Use pdf-parse which is simpler and more reliable for Node.js
    // We force a fresh require to avoid any caching issues
    delete require.cache[require.resolve('pdf-parse')];
    const pdfParse = require('pdf-parse');
    
    // In version 1.1.1, pdf-parse exports the function directly
    // But just in case, we handle if it's an object
    let data;
    
    try {
        if (typeof pdfParse === 'function') {
            data = await pdfParse(pdfBuffer);
        } else if (pdfParse.default && typeof pdfParse.default === 'function') {
            data = await pdfParse.default(pdfBuffer);
        } else {
            // Last resort: try calling it anyway
            console.log('⚠️ pdf-parse type is ' + typeof pdfParse + ', attempting call...');
            data = await pdfParse(pdfBuffer);
        }
    } catch (parseError) {
        console.error('❌ pdf-parse call failed:', parseError.message);
        throw parseError;
    }
    
    // Clean up text
    let text = data.text || '';
    text = text.replace(/\s+/g, ' ').trim();
    
    console.log(`✅ PDF parsed successfully. Extracted ${text.length} characters.`);
    
    if (text.length < 50) {
        console.warn('⚠️ Warning: Very little text extracted. PDF might be an image.');
    }
    
    return text;
    
  } catch (error) {
    console.error('❌ Error extracting text from PDF:', error.message);
    
    // Return empty string instead of throwing so upload can proceed
    return '';
  }
}

module.exports = {
  extractTextFromPDF
};
