-- ============================================================
-- GuardGuard Supabase Schema Migration
-- Run in Supabase SQL Editor or via supabase CLI
-- ============================================================

-- Enable pgvector extension for semantic similarity search
CREATE EXTENSION IF NOT EXISTS vector;

-- ============================================================
-- documents — LangChain SupabaseVectorStore compatible table
-- Stores known hoax patterns as embeddings
-- ============================================================
CREATE TABLE IF NOT EXISTS documents (
  id BIGSERIAL PRIMARY KEY,
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  embedding VECTOR(1536)  -- text-embedding-3-small dimension
);

CREATE INDEX IF NOT EXISTS documents_embedding_idx
  ON documents USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);

-- Match documents function for LangChain SupabaseVectorStore
CREATE OR REPLACE FUNCTION match_documents(
  query_embedding VECTOR(1536),
  match_count INT DEFAULT 3,
  filter JSONB DEFAULT '{}'
)
RETURNS TABLE (
  id BIGINT,
  content TEXT,
  metadata JSONB,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    d.id,
    d.content,
    d.metadata,
    1 - (d.embedding <=> query_embedding) AS similarity
  FROM documents d
  WHERE d.metadata @> filter
  ORDER BY d.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;

-- ============================================================
-- scans — Anonymized scan history
-- ============================================================
CREATE TABLE IF NOT EXISTS scans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  content_hash TEXT NOT NULL,
  verdict TEXT CHECK (verdict IN ('AMAN', 'MENCURIGAKAN', 'HOAX')),
  confidence INT CHECK (confidence >= 0 AND confidence <= 100),
  kategori TEXT,
  ai_response JSONB,
  model_used TEXT,
  scan_type TEXT DEFAULT 'text' CHECK (scan_type IN ('text', 'image'))
);

CREATE INDEX IF NOT EXISTS scans_created_at_idx ON scans (created_at DESC);
CREATE INDEX IF NOT EXISTS scans_verdict_idx ON scans (verdict);

-- ============================================================
-- ojk_cache — OJK registered fintech entities
-- ============================================================
CREATE TABLE IF NOT EXISTS ojk_cache (
  id SERIAL PRIMARY KEY,
  nama TEXT NOT NULL,
  jenis TEXT,
  status TEXT,
  cached_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ojk_cache_nama_idx ON ojk_cache USING gin (to_tsvector('indonesian', nama));

-- ============================================================
-- kominfo_blocklist — Kominfo blocked domains/URLs
-- ============================================================
CREATE TABLE IF NOT EXISTS kominfo_blocklist (
  id SERIAL PRIMARY KEY,
  domain TEXT UNIQUE NOT NULL,
  reason TEXT,
  blocked_at TIMESTAMPTZ DEFAULT NOW(),
  cached_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS kominfo_domain_idx ON kominfo_blocklist (domain);

-- ============================================================
-- reports — Community scam/hoax reports
-- ============================================================
CREATE TABLE IF NOT EXISTS reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  jenis_penipuan TEXT NOT NULL CHECK (
    jenis_penipuan IN ('hoax', 'penipuan', 'phishing', 'pinjol_ilegal', 'investasi_bodong', 'other')
  ),
  deskripsi TEXT NOT NULL,
  kota TEXT DEFAULT 'Tidak Diketahui',
  verified BOOLEAN DEFAULT FALSE,
  report_count INT DEFAULT 1
);

CREATE INDEX IF NOT EXISTS reports_created_at_idx ON reports (created_at DESC);
CREATE INDEX IF NOT EXISTS reports_kota_jenis_idx ON reports (kota, jenis_penipuan);

-- ============================================================
-- alerts — Aggregated community alerts (auto-generated)
-- ============================================================
CREATE TABLE IF NOT EXISTS alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  jenis TEXT NOT NULL,
  ringkasan TEXT NOT NULL,
  jumlah_laporan INT DEFAULT 0,
  kota TEXT,
  aktif BOOLEAN DEFAULT TRUE
);

CREATE INDEX IF NOT EXISTS alerts_aktif_idx ON alerts (aktif, created_at DESC);

-- Enable Realtime on alerts table
ALTER PUBLICATION supabase_realtime ADD TABLE alerts;
ALTER PUBLICATION supabase_realtime ADD TABLE reports;

-- ============================================================
-- profiles — User profiles & gamification
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  username TEXT UNIQUE,
  kota TEXT,
  guard_points INT DEFAULT 0,
  badges JSONB DEFAULT '[]',
  streak_days INT DEFAULT 0,
  last_activity TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS profiles_kota_idx ON profiles (kota);
CREATE INDEX IF NOT EXISTS profiles_points_idx ON profiles (guard_points DESC);

-- ============================================================
-- lesson_completions — Gamified literacy progress
-- ============================================================
CREATE TABLE IF NOT EXISTS lesson_completions (
  id SERIAL PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES profiles (id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  completed_at TIMESTAMPTZ DEFAULT NOW(),
  skor INT DEFAULT 0,
  UNIQUE (user_id, lesson_id)
);

-- ============================================================
-- RLS Policies (Row Level Security)
-- ============================================================

-- Enable RLS
ALTER TABLE scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE lesson_completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;

-- Scans: only service role can insert, all can read aggregate stats
CREATE POLICY "anyone_can_view_scan_stats" ON scans
  FOR SELECT USING (true);

-- Reports: anyone can insert, all can read
CREATE POLICY "anyone_can_submit_report" ON reports
  FOR INSERT WITH CHECK (true);
CREATE POLICY "anyone_can_read_reports" ON reports
  FOR SELECT USING (true);

-- Alerts: all can read
CREATE POLICY "anyone_can_read_alerts" ON alerts
  FOR SELECT USING (true);

-- Profiles: users can read/update their own profile
CREATE POLICY "users_own_profile" ON profiles
  FOR ALL USING (auth.uid() = id);

-- Lesson completions: users can manage their own
CREATE POLICY "users_own_lessons" ON lesson_completions
  FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- Sample lesson data seed
-- ============================================================
-- Note: The app ships with static lesson data in the codebase
-- This is just for reference

COMMENT ON TABLE scans IS 'Anonymized scan history - content_hash only, no raw content stored';
COMMENT ON TABLE documents IS 'LangChain SupabaseVectorStore - known hoax embeddings';
COMMENT ON TABLE ojk_cache IS 'Cached OJK fintech whitelist - refreshed every 24h';
COMMENT ON TABLE alerts IS 'Auto-generated community alerts - Realtime enabled';
