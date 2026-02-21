-- KORAVO Database Schema
-- Run via: npx supabase db push

-- Clients table
CREATE TABLE IF NOT EXISTS clients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Ingested data tables
CREATE TABLE IF NOT EXISTS ingested_inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    data JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ingested_sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    data JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ingested_financial (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    data JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ingested_exceptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    data JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- SAGE reasoning cycles
CREATE TABLE IF NOT EXISTS sage_cycles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    thread_id TEXT NOT NULL,
    query_type TEXT NOT NULL,
    query_context TEXT,
    context_briefing JSONB,
    narration JSONB,
    reasoning_steps JSONB,
    confidence NUMERIC,
    processing_ms INTEGER,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- SAGE lessons
CREATE TABLE IF NOT EXISTS sage_lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL,
    lesson TEXT NOT NULL,
    lesson_type TEXT,
    impact TEXT,
    source_entities TEXT[],
    applied_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- External connectors (for API/DB sync)
CREATE TABLE IF NOT EXISTS connectors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    client_id UUID REFERENCES clients(id) ON DELETE CASCADE,
    connector_type TEXT NOT NULL,
    config_encrypted JSONB,
    status TEXT DEFAULT 'active',
    last_synced TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_sage_cycles_client ON sage_cycles(client_id);
CREATE INDEX IF NOT EXISTS idx_sage_cycles_created ON sage_cycles(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sage_lessons_client ON sage_lessons(client_id);
CREATE INDEX IF NOT EXISTS idx_ingested_inventory_client ON ingested_inventory(client_id);
CREATE INDEX IF NOT EXISTS idx_ingested_sales_client ON ingested_sales(client_id);

-- Enable Realtime for live feeds
ALTER PUBLICATION supabase_realtime ADD TABLE sage_cycles;
ALTER PUBLICATION supabase_realtime ADD TABLE sage_lessons;

-- Insert default client
INSERT INTO clients (id, name) 
VALUES ('00000000-0000-0000-0000-000000000001', 'Default Client')
ON CONFLICT DO NOTHING;
