-- Phase 2 Enterprise Database Migrations

-- 1. Table for caching AI-generated organization-level insights
CREATE TABLE IF NOT EXISTS enterprise_insights (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    category TEXT NOT NULL CHECK (category IN ('synergy', 'csat', 'retention', 'hiring')),
    insight_text TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- 2. Table for caching employee-to-employee compatibility/synergy reports
CREATE TABLE IF NOT EXISTS enterprise_compatibility_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    participant1_id UUID REFERENCES assessment_participants(id) ON DELETE CASCADE,
    participant2_id UUID REFERENCES assessment_participants(id) ON DELETE CASCADE,
    theme TEXT NOT NULL DEFAULT 'workplace',
    score NUMERIC NOT NULL,
    report_json JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Triggers for updated_at tracking
CREATE TRIGGER update_enterprise_insights_modtime
    BEFORE UPDATE ON enterprise_insights
    FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

CREATE TRIGGER update_enterprise_compatibility_reports_modtime
    BEFORE UPDATE ON enterprise_compatibility_reports
    FOR EACH ROW EXECUTE PROCEDURE update_modified_column();
