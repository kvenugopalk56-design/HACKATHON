-- ============================================================================
-- SmartEdu — Migration 0004: Phase 4 Academic Management Extensions
-- ============================================================================

-- 1. Add optional academic_year_id to students and subjects
ALTER TABLE public.students
  ADD COLUMN IF NOT EXISTS academic_year_id uuid REFERENCES public.academic_years(id) ON DELETE SET NULL;

ALTER TABLE public.subjects
  ADD COLUMN IF NOT EXISTS academic_year_id uuid REFERENCES public.academic_years(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_students_academic_year ON public.students(academic_year_id);
CREATE INDEX IF NOT EXISTS idx_subjects_academic_year ON public.subjects(academic_year_id);

-- 2. Admission Batches table
CREATE TABLE IF NOT EXISTS public.admission_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  batch_label text NOT NULL,
  admission_year integer NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (department_id, batch_label)
);

DROP TRIGGER IF EXISTS trg_admission_batches_updated_at ON public.admission_batches;
CREATE TRIGGER trg_admission_batches_updated_at
  BEFORE UPDATE ON public.admission_batches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.admission_batches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read admission_batches" ON public.admission_batches;
CREATE POLICY "Authenticated users can read admission_batches"
  ON public.admission_batches FOR SELECT TO authenticated USING (true);

DROP POLICY IF EXISTS "HOD and Admin can manage admission_batches" ON public.admission_batches;
CREATE POLICY "HOD and Admin can manage admission_batches"
  ON public.admission_batches FOR ALL TO authenticated
  USING (public.is_hod_or_admin()) WITH CHECK (public.is_hod_or_admin());

INSERT INTO public.admission_batches (department_id, batch_label, admission_year, is_active)
SELECT id, '2023–24', 2023, true
FROM public.departments
WHERE code = 'CSE'
ON CONFLICT (department_id, batch_label) DO NOTHING;

-- 3. Allow HOD and Admin to insert assignment notifications
DROP POLICY IF EXISTS "HOD and Admin can insert notifications" ON public.notifications;
CREATE POLICY "HOD and Admin can insert notifications"
  ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (public.is_hod_or_admin());
