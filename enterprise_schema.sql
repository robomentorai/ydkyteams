-- Enterprise MVP Schema Migration

-- Organizations
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enterprise Admins
CREATE TABLE enterprise_admins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    clerk_id TEXT UNIQUE NOT NULL,
    email TEXT,
    name TEXT,
    role TEXT DEFAULT 'admin',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enterprise Invites
CREATE TABLE enterprise_invites (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    created_by_admin_id UUID REFERENCES enterprise_admins(id) ON DELETE SET NULL,
    token TEXT UNIQUE NOT NULL,
    email TEXT NOT NULL,
    name TEXT,
    participant_type TEXT NOT NULL CHECK (participant_type IN ('candidate', 'employee')),
    department TEXT,
    location TEXT,
    role_title TEXT,
    tags JSONB DEFAULT '[]'::jsonb,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'opened', 'started', 'completed', 'expired', 'cancelled')),
    opened_at TIMESTAMP WITH TIME ZONE,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Assessment Participants
CREATE TABLE assessment_participants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    invite_id UUID REFERENCES enterprise_invites(id) ON DELETE SET NULL,
    email TEXT NOT NULL,
    name TEXT,
    participant_type TEXT,
    department TEXT,
    location TEXT,
    role_title TEXT,
    tags JSONB DEFAULT '[]'::jsonb,
    status TEXT DEFAULT 'invited' CHECK (status IN ('invited', 'opened', 'started', 'completed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enterprise Assessment Sessions
CREATE TABLE enterprise_assessment_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    participant_id UUID REFERENCES assessment_participants(id) ON DELETE CASCADE,
    invite_id UUID REFERENCES enterprise_invites(id) ON DELETE SET NULL,
    session_id TEXT UNIQUE NOT NULL,
    illusion_answers JSONB DEFAULT '[]'::jsonb,
    brain_result JSONB,
    left_brain_score NUMERIC,
    right_brain_score NUMERIC,
    archetype TEXT,
    status TEXT DEFAULT 'started' CHECK (status IN ('started', 'completed')),
    started_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enterprise Character Cards
CREATE TABLE enterprise_character_cards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    participant_id UUID REFERENCES assessment_participants(id) ON DELETE CASCADE,
    assessment_session_id UUID REFERENCES enterprise_assessment_sessions(id) ON DELETE CASCADE,
    personality_card JSONB,
    character_card JSONB,
    growth_card JSONB,
    raw_cards_json JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enterprise Personality Analysis
CREATE TABLE enterprise_personality_analysis (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    participant_id UUID REFERENCES assessment_participants(id) ON DELETE CASCADE,
    assessment_session_id UUID REFERENCES enterprise_assessment_sessions(id) ON DELETE CASCADE,
    analysis_json JSONB,
    raw_llm_response TEXT,
    model_provider TEXT,
    model_name TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enterprise Activity Log
CREATE TABLE enterprise_activity_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    actor_admin_id UUID REFERENCES enterprise_admins(id) ON DELETE SET NULL,
    participant_id UUID REFERENCES assessment_participants(id) ON DELETE SET NULL,
    invite_id UUID REFERENCES enterprise_invites(id) ON DELETE SET NULL,
    event_type TEXT NOT NULL,
    event_message TEXT NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Enterprise Tags
CREATE TABLE enterprise_tags (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    tag_type TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers for updated_at
CREATE TRIGGER update_organizations_modtime
    BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

CREATE TRIGGER update_enterprise_admins_modtime
    BEFORE UPDATE ON enterprise_admins
    FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

CREATE TRIGGER update_enterprise_invites_modtime
    BEFORE UPDATE ON enterprise_invites
    FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

CREATE TRIGGER update_assessment_participants_modtime
    BEFORE UPDATE ON assessment_participants
    FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

CREATE TRIGGER update_enterprise_assessment_sessions_modtime
    BEFORE UPDATE ON enterprise_assessment_sessions
    FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

CREATE TRIGGER update_enterprise_character_cards_modtime
    BEFORE UPDATE ON enterprise_character_cards
    FOR EACH ROW EXECUTE PROCEDURE update_modified_column();

-- Phase 2 Enterprise Database Migrations

-- Table for caching AI-generated organization-level insights
CREATE TABLE IF NOT EXISTS enterprise_insights (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    category TEXT NOT NULL CHECK (category IN ('synergy', 'csat', 'retention', 'hiring')),
    insight_text TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Table for caching employee-to-employee compatibility/synergy reports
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


-- Phase 3 Role and Responsibility Matching
-- Create enterprise_roles table
CREATE TABLE IF NOT EXISTS public.enterprise_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    requirements TEXT,
    ideal_profile JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Create enterprise_role_fit_reports table
CREATE TABLE IF NOT EXISTS public.enterprise_role_fit_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id TEXT NOT NULL,
    role_id UUID REFERENCES public.enterprise_roles(id) ON DELETE CASCADE,
    participant_id UUID REFERENCES public.assessment_participants(id) ON DELETE CASCADE,
    fit_score INTEGER NOT NULL,
    report_json JSONB DEFAULT '{}'::jsonb NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(role_id, participant_id)
);

-- Add indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_enterprise_roles_org ON public.enterprise_roles(organization_id);
CREATE INDEX IF NOT EXISTS idx_enterprise_role_fit_reports_org ON public.enterprise_role_fit_reports(organization_id);
CREATE INDEX IF NOT EXISTS idx_enterprise_role_fit_reports_role ON public.enterprise_role_fit_reports(role_id);
CREATE INDEX IF NOT EXISTS idx_enterprise_role_fit_reports_part ON public.enterprise_role_fit_reports(participant_id);


