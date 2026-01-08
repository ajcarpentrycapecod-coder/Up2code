const { GoogleGenerativeAI } = require('@google/generative-ai');
const path = require('path');
const fs = require('fs');

let genAI = null;
let lastApiKey = null;

/**
 * Reload .env file to get latest API key
 */
function reloadEnv() {
  const envPath = path.join(__dirname, '..', '.env');
  if (fs.existsSync(envPath)) {
    require('dotenv').config({ path: envPath, override: true });
    console.log('🔄 Reloaded .env file');
  } else {
    console.warn('⚠️ .env file not found at:', envPath);
  }
}

/**
 * Get or create Gemini AI client, checking for API key updates
 */
function getGeminiClient() {
  // Always reload .env to get latest API key
  reloadEnv();
  
  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey) {
    console.warn('⚠️ GEMINI_API_KEY not found in environment variables');
    return null;
  }
  
  // If API key changed or client doesn't exist, create/update it
  if (apiKey !== lastApiKey) {
    try {
      genAI = new GoogleGenerativeAI(apiKey);
      lastApiKey = apiKey;
      console.log('✅ Gemini client initialized with API key (length:', apiKey.length, ')');
    } catch (error) {
      console.error('❌ Error initializing Gemini client:', error.message);
      return null;
    }
  }
  
  return genAI;
}

/**
 * Extract Workers Comp and Liability expiration dates from PDF text using Gemini
 * @param {string} pdfText - The extracted text from the PDF
 * @returns {Promise<{workers_comp_expiry: string|null, liability_expiry: string|null}>}
 */
async function extractDatesFromText(pdfText) {
  // Reload .env to ensure we have the latest API key
  reloadEnv();
  
  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey || !apiKey.trim()) {
    console.warn('⚠️ Gemini API key not configured. Skipping date extraction.');
    console.warn('   Please configure GEMINI_API_KEY in server/.env file');
    return { workers_comp_expiry: null, liability_expiry: null };
  }

  console.log('🔑 Gemini API key found (length:', apiKey.length, '), initializing client...');
  const client = getGeminiClient();
  if (!client) {
    console.error('❌ Failed to initialize Gemini client. Skipping date extraction.');
    return { workers_comp_expiry: null, liability_expiry: null };
  }

  try {
    console.log('🤖 Calling Gemini API with PDF text...');
    console.log('📝 PDF text length:', pdfText.length, 'characters');
    const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `You are analyzing an insurance certificate document. Your task is to extract ONLY the EXPIRATION dates for Workers' Compensation and General Liability insurance.

CRITICAL INSTRUCTIONS - FOLLOW EXACTLY:
1. Search for "Workers' Compensation" or "Workers Comp" or "WC" sections and find the EXPIRATION DATE (not effective date, not issue date)
2. Search for "General Liability" or "Liability" or "GL" or "CGL" sections and find the EXPIRATION DATE (not effective date, not issue date)
3. Look for tables or sections that list coverage types with corresponding expiration dates
4. The expiration date is the END date when the policy expires, typically labeled as "Expiration", "Expires", "Exp Date", "Expiration Date", or "Policy Expiration"
5. Dates may appear in formats like MM/DD/YYYY, MM-DD-YYYY, or written out - convert ALL to YYYY-MM-DD format
6. If you see a date range like "06/10/2025 to 06/10/2026", the expiration is the END date: 06/10/2026
7. If both coverages share the same expiration date, return that same date for both fields
8. If a date is not found after thorough search, return null for that field

DATE FORMATTING RULES:
- Input: 06/10/2026 → Output: 2026-06-10
- Input: 6/10/2026 → Output: 2026-06-10  
- Input: 2026-06-10 → Output: 2026-06-10 (already correct)
- Always use YYYY-MM-DD format with zero-padded months and days

OUTPUT FORMAT - CRITICAL:
You MUST return ONLY valid JSON with no markdown, no explanations, no code blocks. Just the raw JSON object.

Required format: {"workers_comp_expiry":"YYYY-MM-DD","liability_expiry":"YYYY-MM-DD"}

If date not found: {"workers_comp_expiry":null,"liability_expiry":"2026-06-10"}

DO NOT include any text before or after the JSON. Start with { and end with }.

PDF Text to analyze:
${pdfText.substring(0, 100000)}`; // Limit to 100k chars to avoid token limits

    console.log('📤 Sending request to Gemini API...');
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    console.log('📥 Received response from Gemini (first 500 chars):', text.substring(0, 500));

    const parsed = parseGeminiResponse(text);
    console.log('✅ Parsed dates:', parsed);
    return parsed;
  } catch (error) {
    console.error('❌ Error extracting dates with Gemini:', error.message);
    console.error('   Error code:', error.code || 'N/A');
    console.error('   Error details:', error);
    
    // Check for specific error types
    if (error.message && error.message.includes('API_KEY_INVALID')) {
      console.error('   ⚠️ The API key appears to be invalid. Please check your GEMINI_API_KEY in server/.env');
    } else if (error.message && error.message.includes('QUOTA')) {
      console.error('   ⚠️ API quota exceeded. Please check your Gemini API quota.');
    } else if (error.message && error.message.includes('PERMISSION')) {
      console.error('   ⚠️ Permission denied. Please check your API key permissions.');
    }
    
    // Return null dates on error - user can manually enter them
    return { workers_comp_expiry: null, liability_expiry: null };
  }
}

/**
 * Extract dates from an image using Gemini Vision API
 * @param {Buffer} imageBuffer - The image file as a buffer
 * @param {string} mimeType - The MIME type of the image (e.g., 'image/jpeg', 'image/png')
 * @returns {Promise<{workers_comp_expiry: string|null, liability_expiry: string|null}>}
 */
async function extractDatesFromImage(imageBuffer, mimeType) {
  // Reload .env to ensure we have the latest API key
  reloadEnv();
  
  const apiKey = process.env.GEMINI_API_KEY;
  
  if (!apiKey || !apiKey.trim()) {
    console.warn('⚠️ Gemini API key not configured. Skipping date extraction.');
    console.warn('   Please configure GEMINI_API_KEY in server/.env file');
    return { workers_comp_expiry: null, liability_expiry: null };
  }

  console.log('🔑 Gemini API key found (length:', apiKey.length, '), initializing client for image analysis...');
  const client = getGeminiClient();
  if (!client) {
    console.error('❌ Failed to initialize Gemini client. Skipping date extraction.');
    return { workers_comp_expiry: null, liability_expiry: null };
  }

  try {
    console.log('🤖 Calling Gemini Vision API with image...');
    console.log('📸 Image size:', imageBuffer.length, 'bytes, MIME type:', mimeType);
    const model = client.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Convert image buffer to base64
    const base64Image = imageBuffer.toString('base64');

    const prompt = `You are analyzing an insurance certificate document (image/photo). Carefully examine the document and extract the expiration dates for Workers' Compensation and General Liability insurance.

CRITICAL INSTRUCTIONS - READ CAREFULLY:
1. Look for expiration dates related to "Workers' Compensation", "Workers Comp", "WC", "Workers Compensation", "Workers' Comp", or similar terms
2. Look for expiration dates related to "General Liability", "Liability", "GL", "Commercial General Liability", "CGL", or similar terms
3. Read all text carefully, including dates in various formats (MM/DD/YYYY, MM-DD-YYYY, YYYY-MM-DD, Month DD, YYYY, etc.)
4. Convert ALL dates to YYYY-MM-DD format (e.g., 06/10/2026 becomes 2026-06-10)
5. If a date is not found, return null for that field
6. ONLY extract dates that are clearly EXPIRATION dates, not policy start dates, effective dates, or issue dates
7. Be very careful to read dates accurately from the image
8. Look for fields labeled "Expiration Date", "Expires", "Expiry Date", "Policy Expiration", "Expiration", "Exp Date", etc.
9. The expiration date is usually the END date of the policy period, not the start date
10. If you see a date range (e.g., "Policy Period: 06/10/2025 to 06/10/2026"), use the END date (06/10/2026) as the expiration date
11. Be very careful to distinguish between "Effective Date" (start) and "Expiration Date" (end)
12. If both Workers Comp and General Liability have the same expiration date, return that same date for both fields

IMPORTANT FORMATTING:
- You MUST return ONLY valid JSON with no additional text, explanations, or markdown formatting
- Start your response with { and end with }
- Use the exact format: {"workers_comp_expiry":"YYYY-MM-DD","liability_expiry":"YYYY-MM-DD"}
- If a date is not found, use null (without quotes): {"workers_comp_expiry":null,"liability_expiry":"2026-06-10"}

EXAMPLES:
- If you see "Workers Comp Expiration: 06/10/2026" → return "2026-06-10"
- If you see "General Liability Expires: 6/10/2026" → return "2026-06-10"
- If you see "Policy Period: 06/10/2025 - 06/10/2026" → use "2026-06-10" as expiration`;

    console.log('📤 Sending image to Gemini Vision API...');
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Image,
          mimeType: mimeType
        }
      }
    ]);

    const response = await result.response;
    const text = response.text();
    
    console.log('📥 Received response from Gemini (first 500 chars):', text.substring(0, 500));

    const parsed = parseGeminiResponse(text);
    console.log('✅ Parsed dates:', parsed);
    return parsed;
  } catch (error) {
    console.error('❌ Error extracting dates from image with Gemini:', error.message);
    console.error('   Error code:', error.code || 'N/A');
    console.error('   Error details:', error);
    
    // Check for specific error types
    if (error.message && error.message.includes('API_KEY_INVALID')) {
      console.error('   ⚠️ The API key appears to be invalid. Please check your GEMINI_API_KEY in server/.env');
    } else if (error.message && error.message.includes('QUOTA')) {
      console.error('   ⚠️ API quota exceeded. Please check your Gemini API quota.');
    } else if (error.message && error.message.includes('PERMISSION')) {
      console.error('   ⚠️ Permission denied. Please check your API key permissions.');
    }
    
    // Return null dates on error - user can manually enter them
    return { workers_comp_expiry: null, liability_expiry: null };
  }
}

/**
 * Parse Gemini API response and extract dates
 * @param {string} text - The response text from Gemini
 * @returns {{workers_comp_expiry: string|null, liability_expiry: string|null}}
 */
function parseGeminiResponse(text) {
  try {
    console.log('🔍 Parsing Gemini response...');
    console.log('📄 Full response (first 1000 chars):', text.substring(0, 1000));
    
    // Extract JSON from the response (may have markdown code blocks)
    let jsonText = text.trim();
    
    // Remove markdown code blocks if present
    if (jsonText.includes('```json')) {
      jsonText = jsonText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      console.log('📝 Removed markdown code blocks (json)');
    } else if (jsonText.includes('```')) {
      jsonText = jsonText.replace(/```/g, '');
      console.log('📝 Removed markdown code blocks');
    }

    // Remove any leading/trailing whitespace or newlines
    jsonText = jsonText.trim();

    // Try to find JSON object in the text (more flexible matching)
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonText = jsonMatch[0];
      console.log('📝 Extracted JSON from text');
    } else {
      console.warn('⚠️ No JSON object found in response. Trying to parse entire text as JSON...');
    }

    console.log('📄 JSON text to parse (first 500 chars):', jsonText.substring(0, 500));

    // Parse the JSON response
    let extracted;
    try {
      extracted = JSON.parse(jsonText);
      console.log('✅ Successfully parsed JSON:', JSON.stringify(extracted, null, 2));
    } catch (parseError) {
      console.error('❌ JSON parse error:', parseError.message);
      console.error('📄 Problematic JSON text:', jsonText);
      
      // Try to extract dates manually using regex as fallback
      console.log('🔄 Attempting fallback: extracting dates using regex...');
      const workersCompMatch = jsonText.match(/workers_comp_expiry["\s:]*["']?([^"',}\s]+)["']?/i);
      const liabilityMatch = jsonText.match(/liability_expiry["\s:]*["']?([^"',}\s]+)["']?/i);
      
      if (workersCompMatch || liabilityMatch) {
        extracted = {
          workers_comp_expiry: workersCompMatch ? workersCompMatch[1] : null,
          liability_expiry: liabilityMatch ? liabilityMatch[1] : null
        };
        console.log('✅ Extracted dates using fallback method:', extracted);
      } else {
        throw parseError; // Re-throw if fallback also fails
      }
    }

    // Validate and format dates
    const workersComp = extracted.workers_comp_expiry 
      ? validateAndFormatDate(extracted.workers_comp_expiry) 
      : null;
    const liability = extracted.liability_expiry 
      ? validateAndFormatDate(extracted.liability_expiry) 
      : null;

    console.log('📅 Formatted dates - Workers Comp:', workersComp, 'Liability:', liability);

    return {
      workers_comp_expiry: workersComp,
      liability_expiry: liability
    };
  } catch (error) {
    console.error('❌ Error parsing Gemini response:', error.message);
    console.error('📄 Full response text:', text);
    console.error('📄 Response length:', text.length);
    console.error('📄 Error stack:', error.stack);
    return { workers_comp_expiry: null, liability_expiry: null };
  }
}

/**
 * Validate and format a date string to YYYY-MM-DD format
 * @param {string} dateStr - Date string in various formats
 * @returns {string|null} - Formatted date or null if invalid
 */
function validateAndFormatDate(dateStr) {
  if (!dateStr || dateStr === 'null' || dateStr === 'None' || dateStr === '') {
    return null;
  }

  try {
    // Remove any whitespace
    dateStr = dateStr.trim();
    
    // If already in YYYY-MM-DD format, validate and return
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const date = new Date(dateStr + 'T00:00:00');
      if (!isNaN(date.getTime())) {
        return dateStr;
      }
    }
    
    // Try to parse various date formats
    let date;
    
    // Try MM/DD/YYYY format first (common in US)
    if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(dateStr)) {
      const parts = dateStr.split('/');
      const month = parseInt(parts[0], 10) - 1;
      const day = parseInt(parts[1], 10);
      const year = parseInt(parts[2], 10);
      date = new Date(year, month, day);
    } else {
      // Try standard Date parsing
      date = new Date(dateStr);
    }
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      console.warn('⚠️ Invalid date format:', dateStr);
      return null;
    }

    // Format as YYYY-MM-DD
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    const formatted = `${year}-${month}-${day}`;
    console.log(`📅 Formatted date: "${dateStr}" → "${formatted}"`);
    return formatted;
  } catch (error) {
    console.error('❌ Error formatting date:', dateStr, error);
    return null;
  }
}

module.exports = {
  extractDatesFromText,
  extractDatesFromImage
};

