-- ============================================================================
-- SmartEdu — Migration 0008: Phase 7 Interventions, History & Report Logs
-- ============================================================================

-- 1. Extend faculty_interventions
ALTER TABLE public.faculty_interventions
  ADD COLUMN IF NOT EXISTS academic_year_id uuid REFERENCES public.academic_years(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS semester_id uuid REFERENCES public.semesters(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS section_id uuid REFERENCES public.sections(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS identified_problem text,
  ADD COLUMN IF NOT EXISTS recommended_action text,
  ADD COLUMN IF NOT EXISTS intervention_date date NOT NULL DEFAULT CURRENT_DATE,
  ADD COLUMN IF NOT EXISTS outcome text,
  ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.faculty_interventions
  DROP CONSTRAINT IF EXISTS faculty_interventions_intervention_type_check;
ALTER TABLE public.faculty_interventions
  ADD CONSTRAINT faculty_interventions_intervention_type_check
  CHECK (
    intervention_type IN (
      'Academic Counselling',
      'Remedial Classes',
      'Attendance Improvement',
      'Subject-specific Support',
      'Backlog Assistance',
      'Assignment Support',
      'Performance Monitoring',
      'Counselling',
      'Remedial Class',
      'Parent Notification',
      'Academic Support',
      'Other'
    )
  );

ALTER TABLE public.faculty_interventions
  DROP CONSTRAINT IF EXISTS faculty_interventions_status_check;
ALTER TABLE public.faculty_interventions
  ADD CONSTRAINT faculty_interventions_status_check
  CHECK (status IN ('Pending', 'In Progress', 'Completed', 'Cancelled'));

CREATE INDEX IF NOT EXISTS idx_interventions_followup
  ON public.faculty_interventions(follow_up_date, status);

-- 2. Intervention History table
CREATE TABLE IF NOT EXISTS public.intervention_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  intervention_id uuid NOT NULL REFERENCES public.faculty_interventions(id) ON DELETE CASCADE,
  changed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  previous_status text,
  new_status text NOT NULL,
  previous_faculty_id uuid REFERENCES public.faculty(id) ON DELETE SET NULL,
  new_faculty_id uuid REFERENCES public.faculty(id) ON DELETE SET NULL,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_intervention_history_parent
  ON public.intervention_history(intervention_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_intervention_history_updated_at ON public.intervention_history;
CREATE TRIGGER trg_intervention_history_updated_at
  BEFORE UPDATE ON public.intervention_history
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.intervention_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "HOD reads all intervention_history; Faculty reads own" ON public.intervention_history;
CREATE POLICY "HOD reads all intervention_history; Faculty reads own"
  ON public.intervention_history FOR SELECT TO authenticated
  USING (
    public.is_hod()
    OR EXISTS (
      SELECT 1 FROM public.faculty_interventions fi
      WHERE fi.id = intervention_id AND fi.faculty_id = public.current_faculty_id()
    )
  );

DROP POLICY IF EXISTS "HOD and assigned Faculty can insert intervention_history" ON public.intervention_history;
CREATE POLICY "HOD and assigned Faculty can insert intervention_history"
  ON public.intervention_history FOR INSERT TO authenticated
  WITH CHECK (
    public.is_hod()
    OR EXISTS (
      SELECT 1 FROM public.faculty_interventions fi
      WHERE fi.id = intervention_id AND fi.faculty_id = public.current_faculty_id()
    )
  );

-- 3. Report Generation Logs
CREATE TABLE IF NOT EXISTS public.report_generation_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  generated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role text,
  report_type text NOT NULL,
  export_format text NOT NULL CHECK (export_format IN ('pdf', 'csv', 'xlsx')),
  filters jsonb NOT NULL DEFAULT '{}'::jsonb,
  record_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_report_generation_logs_updated_at ON public.report_generation_logs;
CREATE TRIGGER trg_report_generation_logs_updated_at
  BEFORE UPDATE ON public.report_generation_logs
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.report_generation_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "HOD reads all report logs; users read own" ON public.report_generation_logs;
CREATE POLICY "HOD reads all report logs; users read own"
  ON public.report_generation_logs FOR SELECT TO authenticated
  USING (public.is_hod() OR generated_by = auth.uid());

DROP POLICY IF EXISTS "Authenticated users can insert own report logs" ON public.report_generation_logs;
CREATE POLICY "Authenticated users can insert own report logs"
  ON public.report_generation_logs FOR INSERT TO authenticated
  WITH CHECK (generated_by = auth.uid());

-- 4. Allow in-app notifications for intervention workflows
DROP POLICY IF EXISTS "Authenticated users can create in_app notifications" ON public.notifications;
CREATE POLICY "Authenticated users can create in_app notifications"
  ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (channel = 'in_app');
