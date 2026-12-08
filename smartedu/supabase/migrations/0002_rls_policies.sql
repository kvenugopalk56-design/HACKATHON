-- ============================================================================
-- SmartEdu — Migration 0002: Row Level Security (RLS) Policies & Auth Helpers
-- ============================================================================

-- Helper: get current authenticated user's role
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND is_active = true;
$$;

CREATE OR REPLACE FUNCTION public.is_hod()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() = 'hod', false);
$$;

CREATE OR REPLACE FUNCTION public.is_hod_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_user_role() IN ('hod', 'admin'), false);
$$;

CREATE OR REPLACE FUNCTION public.current_faculty_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT f.id
  FROM public.faculty f
  WHERE f.profile_id = auth.uid()
    AND f.account_status = 'active'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_faculty_assigned_to_class(
  p_subject_id uuid,
  p_section_id uuid,
  p_semester_id uuid,
  p_academic_year_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.faculty_assignments fa
    WHERE fa.faculty_id = public.current_faculty_id()
      AND fa.subject_id = p_subject_id
      AND fa.section_id = p_section_id
      AND fa.semester_id = p_semester_id
      AND fa.academic_year_id = p_academic_year_id
      AND fa.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_faculty_assigned_to_student(p_student_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.students s
    JOIN public.semesters sem ON sem.department_id = s.department_id AND sem.semester_number = s.current_semester
    JOIN public.faculty_assignments fa
      ON fa.section_id = s.section_id
     AND fa.semester_id = sem.id
     AND fa.faculty_id = public.current_faculty_id()
     AND fa.status = 'active'
    WHERE s.id = p_student_id
  );
$$;

-- ============================================================================
-- Enable RLS on all 19 tables
-- ============================================================================
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_years ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.semesters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.demo_data_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.academic_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_academic_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_subject_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.performance_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faculty_interventions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Policies: Configuration & Reference Tables
-- ============================================================================
DROP POLICY IF EXISTS "Authenticated users can read departments" ON public.departments;
CREATE POLICY "Authenticated users can read departments"
  ON public.departments FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "HOD can manage departments" ON public.departments;
CREATE POLICY "HOD can manage departments"
  ON public.departments FOR ALL TO authenticated
  USING (public.is_hod()) WITH CHECK (public.is_hod());

DROP POLICY IF EXISTS "Authenticated users can read academic_years" ON public.academic_years;
CREATE POLICY "Authenticated users can read academic_years"
  ON public.academic_years FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "HOD and Admin can manage academic_years" ON public.academic_years;
CREATE POLICY "HOD and Admin can manage academic_years"
  ON public.academic_years FOR ALL TO authenticated
  USING (public.is_hod_or_admin()) WITH CHECK (public.is_hod_or_admin());

DROP POLICY IF EXISTS "Authenticated users can read semesters" ON public.semesters;
CREATE POLICY "Authenticated users can read semesters"
  ON public.semesters FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "HOD and Admin can manage semesters" ON public.semesters;
CREATE POLICY "HOD and Admin can manage semesters"
  ON public.semesters FOR ALL TO authenticated
  USING (public.is_hod_or_admin()) WITH CHECK (public.is_hod_or_admin());

DROP POLICY IF EXISTS "Authenticated users can read sections" ON public.sections;
CREATE POLICY "Authenticated users can read sections"
  ON public.sections FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "HOD and Admin can manage sections" ON public.sections;
CREATE POLICY "HOD and Admin can manage sections"
  ON public.sections FOR ALL TO authenticated
  USING (public.is_hod_or_admin()) WITH CHECK (public.is_hod_or_admin());

DROP POLICY IF EXISTS "Authenticated users can read subjects" ON public.subjects;
CREATE POLICY "Authenticated users can read subjects"
  ON public.subjects FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "HOD and Admin can manage subjects" ON public.subjects;
CREATE POLICY "HOD and Admin can manage subjects"
  ON public.subjects FOR ALL TO authenticated
  USING (public.is_hod_or_admin()) WITH CHECK (public.is_hod_or_admin());

DROP POLICY IF EXISTS "Authenticated users can read subject_credits" ON public.subject_credits;
CREATE POLICY "Authenticated users can read subject_credits"
  ON public.subject_credits FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "HOD and Admin can manage subject_credits" ON public.subject_credits;
CREATE POLICY "HOD and Admin can manage subject_credits"
  ON public.subject_credits FOR ALL TO authenticated
  USING (public.is_hod_or_admin()) WITH CHECK (public.is_hod_or_admin());

-- ============================================================================
-- Policies: profiles (users cannot escalate their own role)
-- ============================================================================
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.is_hod_or_admin());

DROP POLICY IF EXISTS "HOD can manage all profiles" ON public.profiles;
CREATE POLICY "HOD can manage all profiles"
  ON public.profiles FOR ALL TO authenticated
  USING (public.is_hod()) WITH CHECK (public.is_hod());

DROP POLICY IF EXISTS "Admin can insert faculty profiles only" ON public.profiles;
CREATE POLICY "Admin can insert faculty profiles only"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (public.current_user_role() = 'admin' AND role = 'faculty');

-- ============================================================================
-- Policies: faculty & faculty_assignments
-- ============================================================================
DROP POLICY IF EXISTS "Faculty can read own record; HOD/Admin read all" ON public.faculty;
CREATE POLICY "Faculty can read own record; HOD/Admin read all"
  ON public.faculty FOR SELECT TO authenticated
  USING (profile_id = auth.uid() OR public.is_hod_or_admin());

DROP POLICY IF EXISTS "HOD and Admin can manage faculty" ON public.faculty;
CREATE POLICY "HOD and Admin can manage faculty"
  ON public.faculty FOR ALL TO authenticated
  USING (public.is_hod_or_admin()) WITH CHECK (public.is_hod_or_admin());

DROP POLICY IF EXISTS "Faculty read own assignments; HOD/Admin read all" ON public.faculty_assignments;
CREATE POLICY "Faculty read own assignments; HOD/Admin read all"
  ON public.faculty_assignments FOR SELECT TO authenticated
  USING (faculty_id = public.current_faculty_id() OR public.is_hod_or_admin());

DROP POLICY IF EXISTS "HOD and Admin can manage faculty_assignments" ON public.faculty_assignments;
CREATE POLICY "HOD and Admin can manage faculty_assignments"
  ON public.faculty_assignments FOR ALL TO authenticated
  USING (public.is_hod_or_admin()) WITH CHECK (public.is_hod_or_admin());

-- ============================================================================
-- Policies: students
-- ============================================================================
DROP POLICY IF EXISTS "HOD/Admin read all students; Faculty read assigned section/semester students" ON public.students;
CREATE POLICY "HOD/Admin read all students; Faculty read assigned section/semester students"
  ON public.students FOR SELECT TO authenticated
  USING (public.is_hod_or_admin() OR public.is_faculty_assigned_to_student(id));

DROP POLICY IF EXISTS "HOD and Admin can manage students" ON public.students;
CREATE POLICY "HOD and Admin can manage students"
  ON public.students FOR ALL TO authenticated
  USING (public.is_hod_or_admin()) WITH CHECK (public.is_hod_or_admin());

-- ============================================================================
-- Policies: academic_submissions & academic_approvals
-- ============================================================================
DROP POLICY IF EXISTS "Faculty read own submissions; HOD reads all" ON public.academic_submissions;
CREATE POLICY "Faculty read own submissions; HOD reads all"
  ON public.academic_submissions FOR SELECT TO authenticated
  USING (faculty_id = public.current_faculty_id() OR public.is_hod());

DROP POLICY IF EXISTS "Faculty can insert own draft/submitted submissions" ON public.academic_submissions;
CREATE POLICY "Faculty can insert own draft/submitted submissions"
  ON public.academic_submissions FOR INSERT TO authenticated
  WITH CHECK (
    faculty_id = public.current_faculty_id()
    AND public.is_faculty_assigned_to_class(subject_id, section_id, semester_id, academic_year_id)
    AND status IN ('draft', 'submitted')
  );

DROP POLICY IF EXISTS "Faculty can update own unapproved submissions" ON public.academic_submissions;
CREATE POLICY "Faculty can update own unapproved submissions"
  ON public.academic_submissions FOR UPDATE TO authenticated
  USING (faculty_id = public.current_faculty_id() AND status IN ('draft', 'rejected'))
  WITH CHECK (faculty_id = public.current_faculty_id() AND status IN ('draft', 'submitted'));

DROP POLICY IF EXISTS "HOD can manage all academic_submissions" ON public.academic_submissions;
CREATE POLICY "HOD can manage all academic_submissions"
  ON public.academic_submissions FOR ALL TO authenticated
  USING (public.is_hod()) WITH CHECK (public.is_hod());

DROP POLICY IF EXISTS "Faculty read approvals for own submissions; HOD reads all" ON public.academic_approvals;
CREATE POLICY "Faculty read approvals for own submissions; HOD reads all"
  ON public.academic_approvals FOR SELECT TO authenticated
  USING (
    public.is_hod()
    OR EXISTS (
      SELECT 1 FROM public.academic_submissions s
      WHERE s.id = submission_id AND s.faculty_id = public.current_faculty_id()
    )
  );

DROP POLICY IF EXISTS "Only HOD can create academic_approvals" ON public.academic_approvals;
CREATE POLICY "Only HOD can create academic_approvals"
  ON public.academic_approvals FOR INSERT TO authenticated
  WITH CHECK (public.is_hod());

-- ============================================================================
-- Policies: student_subject_records & student_academic_records
-- ============================================================================
DROP POLICY IF EXISTS "Read student_subject_records by role and assignment" ON public.student_subject_records;
CREATE POLICY "Read student_subject_records by role and assignment"
  ON public.student_subject_records FOR SELECT TO authenticated
  USING (
    public.is_hod_or_admin()
    OR public.is_faculty_assigned_to_class(subject_id, section_id, semester_id, academic_year_id)
  );

DROP POLICY IF EXISTS "Faculty can insert/update unapproved subject records for assigned classes" ON public.student_subject_records;
CREATE POLICY "Faculty can insert/update unapproved subject records for assigned classes"
  ON public.student_subject_records FOR INSERT TO authenticated
  WITH CHECK (
    public.is_hod()
    OR (
      public.is_faculty_assigned_to_class(subject_id, section_id, semester_id, academic_year_id)
      AND is_approved = false
    )
  );

DROP POLICY IF EXISTS "Faculty can update own unapproved subject records" ON public.student_subject_records;
CREATE POLICY "Faculty can update own unapproved subject records"
  ON public.student_subject_records FOR UPDATE TO authenticated
  USING (
    public.is_hod()
    OR (
      is_approved = false
      AND public.is_faculty_assigned_to_class(subject_id, section_id, semester_id, academic_year_id)
    )
  )
  WITH CHECK (
    public.is_hod()
    OR (
      is_approved = false
      AND public.is_faculty_assigned_to_class(subject_id, section_id, semester_id, academic_year_id)
    )
  );

DROP POLICY IF EXISTS "HOD can delete student_subject_records" ON public.student_subject_records;
CREATE POLICY "HOD can delete student_subject_records"
  ON public.student_subject_records FOR DELETE TO authenticated
  USING (public.is_hod());

DROP POLICY IF EXISTS "Read student_academic_records by role and assignment" ON public.student_academic_records;
CREATE POLICY "Read student_academic_records by role and assignment"
  ON public.student_academic_records FOR SELECT TO authenticated
  USING (public.is_hod_or_admin() OR public.is_faculty_assigned_to_student(student_id));

DROP POLICY IF EXISTS "HOD can manage student_academic_records" ON public.student_academic_records;
CREATE POLICY "HOD can manage student_academic_records"
  ON public.student_academic_records FOR ALL TO authenticated
  USING (public.is_hod()) WITH CHECK (public.is_hod());

-- ============================================================================
-- Policies: performance_predictions & faculty_interventions
-- ============================================================================
DROP POLICY IF EXISTS "Read performance_predictions by role and assignment" ON public.performance_predictions;
CREATE POLICY "Read performance_predictions by role and assignment"
  ON public.performance_predictions FOR SELECT TO authenticated
  USING (public.is_hod_or_admin() OR public.is_faculty_assigned_to_student(student_id));

DROP POLICY IF EXISTS "HOD can manage performance_predictions" ON public.performance_predictions;
CREATE POLICY "HOD can manage performance_predictions"
  ON public.performance_predictions FOR ALL TO authenticated
  USING (public.is_hod()) WITH CHECK (public.is_hod());

DROP POLICY IF EXISTS "Faculty read/write own interventions; HOD reads all" ON public.faculty_interventions;
CREATE POLICY "Faculty read/write own interventions; HOD reads all"
  ON public.faculty_interventions FOR SELECT TO authenticated
  USING (public.is_hod() OR faculty_id = public.current_faculty_id());

DROP POLICY IF EXISTS "Faculty can insert own interventions for assigned students" ON public.faculty_interventions;
CREATE POLICY "Faculty can insert own interventions for assigned students"
  ON public.faculty_interventions FOR INSERT TO authenticated
  WITH CHECK (
    public.is_hod()
    OR (faculty_id = public.current_faculty_id() AND public.is_faculty_assigned_to_student(student_id))
  );

DROP POLICY IF EXISTS "Faculty can update own interventions; HOD manages all" ON public.faculty_interventions;
CREATE POLICY "Faculty can update own interventions; HOD manages all"
  ON public.faculty_interventions FOR UPDATE TO authenticated
  USING (public.is_hod() OR faculty_id = public.current_faculty_id())
  WITH CHECK (public.is_hod() OR faculty_id = public.current_faculty_id());

-- ============================================================================
-- Policies: notifications, audit_logs, demo_data_batches
-- ============================================================================
DROP POLICY IF EXISTS "Users read own notifications; HOD reads all" ON public.notifications;
CREATE POLICY "Users read own notifications; HOD reads all"
  ON public.notifications FOR SELECT TO authenticated
  USING (recipient_profile_id = auth.uid() OR public.is_hod());

DROP POLICY IF EXISTS "HOD can manage notifications" ON public.notifications;
CREATE POLICY "HOD can manage notifications"
  ON public.notifications FOR ALL TO authenticated
  USING (public.is_hod()) WITH CHECK (public.is_hod());

DROP POLICY IF EXISTS "Only HOD can read audit_logs" ON public.audit_logs;
CREATE POLICY "Only HOD can read audit_logs"
  ON public.audit_logs FOR SELECT TO authenticated
  USING (public.is_hod());

DROP POLICY IF EXISTS "Authenticated users can append audit_logs" ON public.audit_logs;
CREATE POLICY "Authenticated users can append audit_logs"
  ON public.audit_logs FOR INSERT TO authenticated
  WITH CHECK (actor_profile_id = auth.uid());

DROP POLICY IF EXISTS "HOD and Admin can manage demo_data_batches" ON public.demo_data_batches;
CREATE POLICY "HOD and Admin can manage demo_data_batches"
  ON public.demo_data_batches FOR ALL TO authenticated
  USING (public.is_hod_or_admin()) WITH CHECK (public.is_hod_or_admin());
