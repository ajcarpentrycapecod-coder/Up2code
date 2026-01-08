const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

let supabase = null;

if (!supabaseUrl || !supabaseKey) {
  console.error('⚠️ WARNING: Missing Supabase credentials. Please set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env file');
  console.error('   The application will not function properly without these credentials.');
  console.error('   Server will attempt to start anyway, but database operations will fail.');
} else {
  try {
    supabase = createClient(supabaseUrl, supabaseKey);
    console.log('✓ Supabase client initialized');
  } catch (error) {
    console.error('❌ Error initializing Supabase client:', error.message);
  }
}

const init = async () => {
  if (!supabase) {
    console.error('❌ Cannot initialize database: Supabase credentials not configured');
    console.error('   Please add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to server/.env file');
    return Promise.reject(new Error('Supabase credentials not configured'));
  }
  
  try {
    // Test connection by trying to query a table
    const { data, error } = await supabase.from('subcontractors').select('id').limit(1);
    if (error && error.code !== 'PGRST116') { // PGRST116 = table doesn't exist (expected on first run)
      console.warn('⚠️ Supabase connection warning:', error.message);
      console.log('   Note: Make sure you have run the SQL migration script in Supabase Dashboard');
    }
    console.log('✓ Connected to Supabase database');
    return Promise.resolve();
  } catch (err) {
    console.error('❌ Error connecting to Supabase:', err.message);
    return Promise.reject(err);
  }
};

const getDb = () => {
  if (!supabase) {
    throw new Error('Supabase client not initialized. Please configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env file');
  }
  return supabase;
};

module.exports = {
  init,
  getDb
};
