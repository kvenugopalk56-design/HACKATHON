-- ============================================================================
-- SmartEdu — Migration 0006: Phase 6 Analytics & Risk Configuration
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.analytics_configurations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL UNIQUE REFERENCES public.departments(id) ON DELETE CASCADE,
  category_thresholds jsonb NOT NULL DEFAULT '{
    "excellent_min_cgpa": 8.5,
    "excellent_min_attendance": 85,
    "good_min_cgpa": 7.0,
    "good_min_attendance": 75,
    "average_min_cgpa": 5.5,
    "average_min_attendance": 65
  }'::jsonb,
  risk_thresholds jsonb NOT NULL DEFAULT '{
    "min_attendance_warning": 75,
    "critical_attendance": 65,
    "low_sgpa_threshold": 6.0,
    "sgpa_drop_threshold": 0.75,
    "high_risk_score_min": 60,
    "medium_risk_score_min": 30
  }'::jsonb,
  configured_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_analytics_configurations_updated_at ON public.analytics_configurations;
CREATE TRIGGER trg_analytics_configurations_updated_at
  BEFORE UPDATE ON public.analytics_configurations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.analytics_configurations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read analytics_configurations" ON public.analytics_configurations;
CREATE POLICY "Authenticated users can read analytics_configurations"
  ON public.analytics_configurations FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Only HOD can manage analytics_configurations" ON public.analytics_configurations;
CREATE POLICY "Only HOD can manage analytics_configurations"
  ON public.analytics_configurations FOR ALL TO authenticated
  USING (public.is_hod()) WITH CHECK (public.is_hod());

INSERT INTO public.analytics_configurations (department_id)
SELECT id FROM public.departments WHERE code = 'CSE'
ON CONFLICT (department_id) DO NOTHING;
