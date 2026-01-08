const sqlite3 = require('sqlite3').verbose();
const { createClient } = require('@supabase/supabase-js');
const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const sqliteDbPath = path.join(__dirname, 'subcontractors.db');
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Error: Missing Supabase credentials in .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Open SQLite database
const db = new sqlite3.Database(sqliteDbPath, (err) => {
  if (err) {
    console.error('Error opening SQLite database:', err.message);
    process.exit(1);
  }
  console.log('✓ Connected to SQLite database');
});

async function migrateSubcontractors() {
  return new Promise((resolve, reject) => {
    console.log('\n📦 Migrating subcontractors...');
    
    db.all('SELECT * FROM subcontractors', async (err, rows) => {
      if (err) {
        console.error('Error reading subcontractors:', err);
        return reject(err);
      }

      if (rows.length === 0) {
        console.log('  No subcontractors found in SQLite database');
        return resolve([]);
      }

      console.log(`  Found ${rows.length} subcontractor(s)`);

      const migratedIds = [];
      
      for (const row of rows) {
        try {
          // Insert into Supabase
          const { data, error } = await supabase
            .from('subcontractors')
            .insert([{
              id: row.id, // Try to preserve original ID
              company_name: row.company_name,
              email: row.email,
              created_at: row.created_at || new Date().toISOString()
            }])
            .select()
            .single();

          if (error) {
            // If ID conflict, try without specifying ID (let Supabase generate it)
            if (error.code === '23505') { // Unique violation
              console.log(`  ⚠ ID ${row.id} already exists, generating new ID...`);
              const { data: newData, error: newError } = await supabase
                .from('subcontractors')
                .insert([{
                  company_name: row.company_name,
                  email: row.email,
                  created_at: row.created_at || new Date().toISOString()
                }])
                .select()
                .single();

              if (newError) {
                console.error(`  ✗ Error migrating ${row.company_name}:`, newError.message);
                continue;
              }
              
              migratedIds.push({ oldId: row.id, newId: newData.id, data: newData });
              console.log(`  ✓ Migrated: ${row.company_name} (new ID: ${newData.id})`);
            } else {
              console.error(`  ✗ Error migrating ${row.company_name}:`, error.message);
            }
          } else {
            migratedIds.push({ oldId: row.id, newId: data.id, data: data });
            console.log(`  ✓ Migrated: ${row.company_name} (ID: ${data.id})`);
          }
        } catch (error) {
          console.error(`  ✗ Error migrating ${row.company_name}:`, error.message);
        }
      }

      resolve(migratedIds);
    });
  });
}

async function migrateCertificates(subcontractorMap) {
  return new Promise((resolve, reject) => {
    console.log('\n📄 Migrating certificates...');
    
    db.all('SELECT * FROM certificates', async (err, rows) => {
      if (err) {
        console.error('Error reading certificates:', err);
        return reject(err);
      }

      if (rows.length === 0) {
        console.log('  No certificates found in SQLite database');
        return resolve();
      }

      console.log(`  Found ${rows.length} certificate(s)`);

      for (const row of rows) {
        try {
          // Find the new subcontractor ID
          const mapping = subcontractorMap.find(m => m.oldId === row.subcontractor_id);
          if (!mapping) {
            console.log(`  ⚠ Skipping certificate ${row.id} - subcontractor ${row.subcontractor_id} not found`);
            continue;
          }

          const newSubcontractorId = mapping.newId;
          const oldFilePath = path.join(__dirname, 'uploads', path.basename(row.file_path));

          // Check if file exists locally
          if (fs.existsSync(oldFilePath)) {
            // Read file and upload to Supabase Storage
            const fileBuffer = fs.readFileSync(oldFilePath);
            const fileName = path.basename(row.file_path);
            const storagePath = `${newSubcontractorId}/${fileName}`;

            console.log(`  Uploading file: ${fileName}...`);

            const { data: uploadData, error: uploadError } = await supabase.storage
              .from('certificates')
              .upload(storagePath, fileBuffer, {
                contentType: row.file_path.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg',
                upsert: true
              });

            if (uploadError) {
              console.error(`  ✗ Error uploading ${fileName}:`, uploadError.message);
              continue;
            }

            // Get public URL
            const { data: { publicUrl } } = supabase.storage
              .from('certificates')
              .getPublicUrl(storagePath);

            // Insert certificate record
            const { data: certData, error: certError } = await supabase
              .from('certificates')
              .insert([{
                subcontractor_id: newSubcontractorId,
                file_path: publicUrl,
                file_name: row.file_name || fileName,
                workers_comp_expiry: row.workers_comp_expiry || null,
                liability_expiry: row.liability_expiry || null,
                uploaded_at: row.uploaded_at || new Date().toISOString(),
                is_current: row.is_current !== 0
              }])
              .select()
              .single();

            if (certError) {
              console.error(`  ✗ Error saving certificate ${fileName}:`, certError.message);
            } else {
              console.log(`  ✓ Migrated certificate: ${fileName}`);
            }
          } else {
            console.log(`  ⚠ File not found: ${oldFilePath}, creating record without file...`);
            
            // Create record with old file path (file will need to be uploaded manually)
            const { error: certError } = await supabase
              .from('certificates')
              .insert([{
                subcontractor_id: newSubcontractorId,
                file_path: row.file_path, // Keep old path for reference
                file_name: row.file_name || path.basename(row.file_path),
                workers_comp_expiry: row.workers_comp_expiry || null,
                liability_expiry: row.liability_expiry || null,
                uploaded_at: row.uploaded_at || new Date().toISOString(),
                is_current: row.is_current !== 0
              }]);

            if (certError) {
              console.error(`  ✗ Error saving certificate record:`, certError.message);
            } else {
              console.log(`  ✓ Created certificate record (file missing): ${row.file_name}`);
            }
          }
        } catch (error) {
          console.error(`  ✗ Error migrating certificate ${row.id}:`, error.message);
        }
      }

      resolve();
    });
  });
}

async function main() {
  try {
    console.log('🚀 Starting data migration from SQLite to Supabase...\n');

    // Test Supabase connection
    const { data, error } = await supabase.from('subcontractors').select('id').limit(1);
    if (error && error.code !== 'PGRST116') {
      console.error('Error connecting to Supabase:', error.message);
      console.log('\n⚠ Make sure you have:');
      console.log('  1. Run the SQL migration script in Supabase Dashboard');
      console.log('  2. Created the "certificates" storage bucket');
      process.exit(1);
    }
    console.log('✓ Connected to Supabase\n');

    // Migrate subcontractors
    const subcontractorMap = await migrateSubcontractors();

    if (subcontractorMap.length === 0) {
      console.log('\n✅ Migration complete - no data to migrate');
      db.close();
      process.exit(0);
    }

    // Migrate certificates
    await migrateCertificates(subcontractorMap);

    console.log('\n✅ Migration complete!');
    console.log(`\n📊 Summary:`);
    console.log(`   - Migrated ${subcontractorMap.length} subcontractor(s)`);
    console.log(`   - Check the logs above for certificate migration status`);

    db.close();
    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    db.close();
    process.exit(1);
  }
}

main();

