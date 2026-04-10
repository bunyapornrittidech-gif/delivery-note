-- Migration 001: Create all tables
-- Run this in Supabase SQL Editor (Dashboard > SQL Editor)

-- 1. projects (Project registry keyed by Job No.)
CREATE TABLE IF NOT EXISTS projects (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  job_no TEXT UNIQUE NOT NULL,
  project_name TEXT NOT NULL,
  customer_name TEXT DEFAULT '',
  contract_no TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access" ON projects
  FOR ALL USING (true) WITH CHECK (true);

-- 2. projects_master (Master Data, linked to projects by job_no)
CREATE TABLE IF NOT EXISTS projects_master (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  piece_mark TEXT UNIQUE NOT NULL,
  description TEXT DEFAULT '',
  total_qty FLOAT DEFAULT 0,
  unit TEXT DEFAULT 'pcs',
  net_weight FLOAT DEFAULT 0,
  job_no TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE projects_master ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access" ON projects_master
  FOR ALL USING (true) WITH CHECK (true);

-- 3. delivery_notes
CREATE TABLE IF NOT EXISTS delivery_notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  dn_number TEXT UNIQUE NOT NULL,
  delivery_date DATE DEFAULT CURRENT_DATE,
  vehicle_reg TEXT DEFAULT '',
  driver_name TEXT DEFAULT '',
  ref_no TEXT DEFAULT '',
  job_no TEXT DEFAULT '',
  project_name TEXT DEFAULT '',
  customer_name TEXT DEFAULT '',
  contract_no TEXT DEFAULT '',
  remarks TEXT DEFAULT '',
  sender_name TEXT DEFAULT '',
  sender_dept TEXT DEFAULT '',
  prepared_by TEXT DEFAULT '',
  checked_by TEXT DEFAULT '',
  approved_by TEXT DEFAULT '',
  status TEXT DEFAULT 'Draft' CHECK (status IN ('Draft', 'Checked', 'Approved')),
  checked_at TIMESTAMPTZ,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE delivery_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access" ON delivery_notes
  FOR ALL USING (true) WITH CHECK (true);

-- 4. delivery_items
CREATE TABLE IF NOT EXISTS delivery_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  dn_id UUID NOT NULL REFERENCES delivery_notes(id) ON DELETE CASCADE,
  piece_mark TEXT NOT NULL,
  description TEXT DEFAULT '',
  quantity FLOAT DEFAULT 0,
  unit TEXT DEFAULT 'pcs',
  weight_at_time FLOAT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE delivery_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access" ON delivery_items
  FOR ALL USING (true) WITH CHECK (true);

-- 5. profiles (User roles)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  full_name TEXT DEFAULT '',
  role TEXT DEFAULT 'Staff' CHECK (role IN ('Admin', 'Staff')),
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access" ON profiles
  FOR ALL USING (true) WITH CHECK (true);

-- 6. Indexes
CREATE INDEX IF NOT EXISTS idx_projects_job_no ON projects(job_no);
CREATE INDEX IF NOT EXISTS idx_projects_master_piece_mark ON projects_master(piece_mark);
CREATE INDEX IF NOT EXISTS idx_projects_master_job_no ON projects_master(job_no);
CREATE INDEX IF NOT EXISTS idx_delivery_notes_status ON delivery_notes(status);
CREATE INDEX IF NOT EXISTS idx_delivery_notes_dn_number ON delivery_notes(dn_number);
CREATE INDEX IF NOT EXISTS idx_delivery_items_dn_id ON delivery_items(dn_id);
