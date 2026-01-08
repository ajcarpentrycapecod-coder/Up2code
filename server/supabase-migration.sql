-- Supabase Migration Script
-- Run this in your Supabase Dashboard -> SQL Editor

-- Create subcontractors table
CREATE TABLE IF NOT EXISTS subcontractors (
  id BIGSERIAL PRIMARY KEY,
  company_name TEXT NOT NULL,
  email TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create certificates table
CREATE TABLE IF NOT EXISTS certificates (
  id BIGSERIAL PRIMARY KEY,
  subcontractor_id BIGINT NOT NULL REFERENCES subcontractors(id) ON DELETE CASCADE,
  file_path TEXT NOT NULL,
  file_name TEXT NOT NULL,
  workers_comp_expiry DATE,
  liability_expiry DATE,
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),
  is_current BOOLEAN DEFAULT true
);

-- Create upload_tokens table
CREATE TABLE IF NOT EXISTS upload_tokens (
  id BIGSERIAL PRIMARY KEY,
  subcontractor_id BIGINT NOT NULL REFERENCES subcontractors(id) ON DELETE CASCADE,
  certificate_type TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  used BOOLEAN DEFAULT false
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_certificates_subcontractor_id ON certificates(subcontractor_id);
CREATE INDEX IF NOT EXISTS idx_certificates_uploaded_at ON certificates(uploaded_at DESC);
CREATE INDEX IF NOT EXISTS idx_upload_tokens_token ON upload_tokens(token);
CREATE INDEX IF NOT EXISTS idx_upload_tokens_subcontractor_id ON upload_tokens(subcontractor_id);

-- Enable Row Level Security (optional, but recommended)
ALTER TABLE subcontractors ENABLE ROW LEVEL SECURITY;
ALTER TABLE certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE upload_tokens ENABLE ROW LEVEL SECURITY;

-- Create policies that allow service_role to access everything
-- (Since we're using service_role key, these are mainly for future-proofing)
CREATE POLICY "Service role can do everything on subcontractors" ON subcontractors
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service role can do everything on certificates" ON certificates
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Service role can do everything on upload_tokens" ON upload_tokens
  FOR ALL USING (true) WITH CHECK (true);


