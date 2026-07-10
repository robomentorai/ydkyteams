-- Migration: Phase 3 Role and Responsibility Matching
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
