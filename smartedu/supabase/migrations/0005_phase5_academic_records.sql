-- ============================================================================
-- SmartEdu — Migration 0005: Phase 5 Academic Records, Attendance & Grading
-- ============================================================================

-- 1. Extend student_subject_records with detailed attendance & audit fields
ALTER TABLE public.student_subject_records
  ADD COLUMN IF NOT EXISTS classes_conducted integer CHECK (classes_conducted IS NULL OR classes_conducted >= 0),
  ADD COLUMN IF NOT EXISTS classes_attended integer CHECK (classes_attended IS NULL OR classes_attended >= 0),
  ADD COLUMN IF NOT EXISTS classes_absent integer CHECK (classes_absent IS NULL OR classes_absent >= 0),
  ADD COLUMN IF NOT EXISTS attempt_number integer NOT NULL DEFAULT 1 CHECK (attempt_number >= 1),
  ADD COLUMN IF NOT EXISTS backlog_cleared boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.student_subject_records
  DROP CONSTRAINT IF EXISTS chk_attended_lte_conducted;
ALTER TABLE public.student_subject_records
  ADD CONSTRAINT chk_attended_lte_conducted
  CHECK (
    classes_attended IS NULL
    OR classes_conducted IS NULL
    OR classes_attended <= classes_conducted
  );

-- 2. Extend student_academic_records with CGPA calculation transparency
ALTER TABLE public.student_academic_records
  ADD COLUMN IF NOT EXISTS included_semesters jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS calculation_details jsonb NOT NULL DEFAULT '{}'::jsonb;

-- 3. Configurable Grading & Pass Rules (no invented VTU rules pre-seeded)
CREATE TABLE IF NOT EXISTS public.grading_configurations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  scheme text NOT NULL,
  is_verified boolean NOT NULL DEFAULT false,
  grade_scale jsonb NOT NULL DEFAULT '[]'::jsonb,
  pass_criteria jsonb NOT NULL DEFAULT '{}'::jsonb,
  configured_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (department_id, scheme)
);

DROP TRIGGER IF EXISTS trg_grading_configurations_updated_at ON public.grading_configurations;
CREATE TRIGGER trg_grading_configurations_updated_at
  BEFORE UPDATE ON public.grading_configurations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.grading_configurations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read grading_configurations" ON public.grading_configurations;
CREATE POLICY "Authenticated users can read grading_configurations"
  ON public.grading_configurations FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "Only HOD can manage grading_configurations" ON public.grading_configurations;
CREATE POLICY "Only HOD can manage grading_configurations"
  ON public.grading_configurations FOR ALL TO authenticated
  USING (public.is_hod()) WITH CHECK (public.is_hod());
