-- Brand Profiles Table (stores the extracted DNA)
CREATE TABLE IF NOT EXISTS brand_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_email TEXT NOT NULL,
  company_name TEXT,
  website_url TEXT NOT NULL,
  tagline TEXT,
  core_services TEXT[], -- Array of service descriptions
  target_audience TEXT,
  tone_of_voice TEXT,
  key_differentiators TEXT[],
  industry TEXT,
  brand_colors TEXT[],
  raw_analysis_data JSONB, -- Full Gemini response
  status TEXT DEFAULT 'draft' CHECK (status IN ('draft', 'approved', 'archived')),
  share_token TEXT UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Analysis Jobs Table (tracks crawling progress)
CREATE TABLE IF NOT EXISTS analysis_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES brand_profiles(id) ON DELETE CASCADE,
  website_url TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'crawling', 'analyzing', 'completed', 'failed')),
  pages_crawled INTEGER DEFAULT 0,
  total_pages INTEGER DEFAULT 0,
  error_message TEXT,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Share Tokens Table (secure magic links)
CREATE TABLE IF NOT EXISTS share_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES brand_profiles(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  access_count INTEGER DEFAULT 0,
  last_accessed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE brand_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE analysis_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE share_tokens ENABLE ROW LEVEL SECURITY;

-- RLS Policies (Public access for now - we'll use tokens for security)
CREATE POLICY "Anyone can view brand profiles" ON brand_profiles FOR SELECT USING (true);
CREATE POLICY "Anyone can insert brand profiles" ON brand_profiles FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update brand profiles" ON brand_profiles FOR UPDATE USING (true);

CREATE POLICY "Anyone can view analysis jobs" ON analysis_jobs FOR SELECT USING (true);
CREATE POLICY "Anyone can insert analysis jobs" ON analysis_jobs FOR INSERT WITH CHECK (true);
CREATE POLICY "Anyone can update analysis jobs" ON analysis_jobs FOR UPDATE USING (true);

CREATE POLICY "Anyone can view share tokens" ON share_tokens FOR SELECT USING (true);
CREATE POLICY "Anyone can insert share tokens" ON share_tokens FOR INSERT WITH CHECK (true);

-- Indexes for performance
CREATE INDEX idx_brand_profiles_email ON brand_profiles(user_email);
CREATE INDEX idx_brand_profiles_token ON brand_profiles(share_token);
CREATE INDEX idx_analysis_jobs_profile ON analysis_jobs(profile_id);
CREATE INDEX idx_share_tokens_token ON share_tokens(token);