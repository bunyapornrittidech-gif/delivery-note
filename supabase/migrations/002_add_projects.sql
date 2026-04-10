-- Migration 002: Add projects table and alter projects_master
-- Run this if you already ran 001_create_tables.sql (old version)
-- If starting fresh, use the updated 001_create_tables.sql instead

-- 1. Create projects table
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

-- 2. Rename project_id → job_no in projects_master
ALTER TABLE projects_master RENAME COLUMN project_id TO job_no;

-- 3. Add foreign key (optional — allows items without a project initially)
ALTER TABLE projects_master DROP CONSTRAINT IF EXISTS projects_master_job_no_fkey;
ALTER TABLE projects_master ADD CONSTRAINT projects_master_job_no_fkey
  FOREIGN KEY (job_no) REFERENCES projects(job_no) ON DELETE SET DEFAULT;

-- 4. Add index on job_no
CREATE INDEX IF NOT EXISTS idx_projects_master_job_no ON projects_master(job_no);
CREATE INDEX IF NOT EXISTS idx_projects_job_no ON projects(job_no);
