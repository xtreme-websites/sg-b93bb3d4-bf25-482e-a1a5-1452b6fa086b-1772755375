-- Create jobs table for async processing (simplified)
CREATE TABLE IF NOT EXISTS analysis_jobs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  website_url TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  progress INTEGER DEFAULT 0,
  current_step TEXT,
  result_profile_id UUID REFERENCES brand_profiles(id),
  error_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE analysis_jobs ENABLE ROW LEVEL SECURITY;

-- Create policies (open for now, will restrict later)
CREATE POLICY "Anyone can view jobs" ON analysis_jobs FOR SELECT USING (true);
CREATE POLICY "Anyone can insert jobs" ON analysis_jobs FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update jobs" ON analysis_jobs FOR UPDATE USING (true);