-- ============================================================================
-- SmartEdu — COMPLETE ALL-IN-ONE SUPABASE SETUP (Migrations 0001 to 0012)
-- Run this ONCE in Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================


-- >>> BEGIN 0001_initial_schema.sql >>>
-- ============================================================================
-- SmartEdu — VTU Student Academic Performance Analytics & Risk Prediction
-- Migration 0001: Normalized Core Schema (19 Tables)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Automatic updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. departments
CREATE TABLE IF NOT EXISTS public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  college_name text NOT NULL,
  college_short_name text NOT NULL,
  university text NOT NULL DEFAULT 'VTU',
  scheme text NOT NULL DEFAULT '2022 Scheme',
  usn_pattern text NOT NULL DEFAULT '^[0-9][A-Z]{2}[0-9]{2}[A-Z]{2}[0-9]{3}$',
  contact_email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. profiles (linked 1:1 with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text NOT NULL,
  role text NOT NULL CHECK (role IN ('hod', 'admin', 'faculty')),
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. academic_years
CREATE TABLE IF NOT EXISTS public.academic_years (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  year_label text NOT NULL,
  is_current boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (department_id, year_label)
);

-- 4. semesters (1 to 8)
CREATE TABLE IF NOT EXISTS public.semesters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  semester_number integer NOT NULL CHECK (semester_number BETWEEN 1 AND 8),
  label text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (department_id, semester_number)
);

-- 5. sections (A, B, C, etc.)
CREATE TABLE IF NOT EXISTS public.sections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (department_id, name)
);

-- 6. demo_data_batches (isolates synthetic demo data from real academic data)
CREATE TABLE IF NOT EXISTS public.demo_data_batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_label text NOT NULL,
  description text,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  record_count integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 7. students
CREATE TABLE IF NOT EXISTS public.students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usn text NOT NULL UNIQUE,
  full_name text NOT NULL,
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE RESTRICT,
  admission_year integer NOT NULL,
  academic_batch text NOT NULL,
  current_semester integer NOT NULL CHECK (current_semester BETWEEN 1 AND 8),
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE RESTRICT,
  academic_status text NOT NULL DEFAULT 'active' CHECK (academic_status IN ('active', 'inactive', 'graduated', 'dropped')),
  email text,
  is_demo boolean NOT NULL DEFAULT false,
  demo_batch_id uuid REFERENCES public.demo_data_batches(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 8. subjects
CREATE TABLE IF NOT EXISTS public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE CASCADE,
  semester_id uuid NOT NULL REFERENCES public.semesters(id) ON DELETE RESTRICT,
  subject_code text NOT NULL,
  subject_name text NOT NULL,
  scheme text NOT NULL DEFAULT '2022 Scheme',
  is_elective boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (department_id, subject_code, scheme)
);

-- 9. subject_credits (configurable credits and max marks per subject)
CREATE TABLE IF NOT EXISTS public.subject_credits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL UNIQUE REFERENCES public.subjects(id) ON DELETE CASCADE,
  credits numeric(4,2) NOT NULL CHECK (credits >= 0),
  max_internal_marks numeric(5,2) NOT NULL DEFAULT 50 CHECK (max_internal_marks >= 0),
  max_assignment_marks numeric(5,2) NOT NULL DEFAULT 0 CHECK (max_assignment_marks >= 0),
  max_external_marks numeric(5,2) NOT NULL DEFAULT 50 CHECK (max_external_marks >= 0),
  max_total_marks numeric(5,2) NOT NULL DEFAULT 100 CHECK (max_total_marks > 0),
  passing_marks numeric(5,2) NOT NULL DEFAULT 40 CHECK (passing_marks >= 0),
  min_attendance_pct numeric(5,2) NOT NULL DEFAULT 75 CHECK (min_attendance_pct BETWEEN 0 AND 100),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 10. faculty
CREATE TABLE IF NOT EXISTS public.faculty (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  faculty_code text NOT NULL UNIQUE,
  full_name text NOT NULL,
  official_email text NOT NULL UNIQUE,
  department_id uuid NOT NULL REFERENCES public.departments(id) ON DELETE RESTRICT,
  designation text NOT NULL,
  account_status text NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 11. faculty_assignments
CREATE TABLE IF NOT EXISTS public.faculty_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id uuid NOT NULL REFERENCES public.faculty(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  semester_id uuid NOT NULL REFERENCES public.semesters(id) ON DELETE RESTRICT,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE RESTRICT,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE RESTRICT,
  assigned_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  assignment_date date NOT NULL DEFAULT CURRENT_DATE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (subject_id, semester_id, section_id, academic_year_id, status)
);

-- 12. academic_submissions
CREATE TABLE IF NOT EXISTS public.academic_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id uuid NOT NULL REFERENCES public.faculty_assignments(id) ON DELETE RESTRICT,
  faculty_id uuid NOT NULL REFERENCES public.faculty(id) ON DELETE RESTRICT,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE RESTRICT,
  semester_id uuid NOT NULL REFERENCES public.semesters(id) ON DELETE RESTRICT,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE RESTRICT,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'submitted', 'approved', 'rejected')),
  submitted_at timestamptz,
  remarks text,
  is_demo boolean NOT NULL DEFAULT false,
  demo_batch_id uuid REFERENCES public.demo_data_batches(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (assignment_id, is_demo)
);

-- 13. academic_approvals
CREATE TABLE IF NOT EXISTS public.academic_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public.academic_submissions(id) ON DELETE CASCADE,
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  decision text NOT NULL CHECK (decision IN ('approved', 'rejected', 'resubmitted')),
  comments text,
  reviewed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 14. student_academic_records (semester-wise summary per student)
CREATE TABLE IF NOT EXISTS public.student_academic_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE RESTRICT,
  semester_id uuid NOT NULL REFERENCES public.semesters(id) ON DELETE RESTRICT,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE RESTRICT,
  sgpa numeric(4,2) CHECK (sgpa IS NULL OR (sgpa >= 0 AND sgpa <= 10)),
  cgpa numeric(4,2) CHECK (cgpa IS NULL OR (cgpa >= 0 AND cgpa <= 10)),
  avg_attendance numeric(5,2) CHECK (avg_attendance IS NULL OR (avg_attendance >= 0 AND avg_attendance <= 100)),
  backlog_count integer NOT NULL DEFAULT 0 CHECK (backlog_count >= 0),
  total_credits_registered numeric(5,2) NOT NULL DEFAULT 0,
  total_credits_earned numeric(5,2) NOT NULL DEFAULT 0,
  is_approved boolean NOT NULL DEFAULT false,
  is_demo boolean NOT NULL DEFAULT false,
  demo_batch_id uuid REFERENCES public.demo_data_batches(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, semester_id, academic_year_id, is_demo)
);

-- 15. student_subject_records (subject-wise marks & attendance)
CREATE TABLE IF NOT EXISTS public.student_subject_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  submission_id uuid REFERENCES public.academic_submissions(id) ON DELETE SET NULL,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE RESTRICT,
  semester_id uuid NOT NULL REFERENCES public.semesters(id) ON DELETE RESTRICT,
  section_id uuid NOT NULL REFERENCES public.sections(id) ON DELETE RESTRICT,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE RESTRICT,
  attendance_percentage numeric(5,2) CHECK (attendance_percentage IS NULL OR (attendance_percentage BETWEEN 0 AND 100)),
  internal_marks numeric(5,2) CHECK (internal_marks IS NULL OR internal_marks >= 0),
  assignment_marks numeric(5,2) CHECK (assignment_marks IS NULL OR assignment_marks >= 0),
  external_marks numeric(5,2) CHECK (external_marks IS NULL OR external_marks >= 0),
  total_marks numeric(6,2) CHECK (total_marks IS NULL OR total_marks >= 0),
  result_status text CHECK (result_status IN ('pass', 'fail', 'pending')),
  is_backlog boolean NOT NULL DEFAULT false,
  is_approved boolean NOT NULL DEFAULT false,
  is_demo boolean NOT NULL DEFAULT false,
  demo_batch_id uuid REFERENCES public.demo_data_batches(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, subject_id, semester_id, academic_year_id, is_demo)
);

-- 16. performance_predictions (explainable rule-based risk & category)
CREATE TABLE IF NOT EXISTS public.performance_predictions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  academic_year_id uuid NOT NULL REFERENCES public.academic_years(id) ON DELETE RESTRICT,
  semester_id uuid NOT NULL REFERENCES public.semesters(id) ON DELETE RESTRICT,
  performance_category text NOT NULL CHECK (performance_category IN ('Excellent', 'Good', 'Average', 'At Risk')),
  risk_level text NOT NULL CHECK (risk_level IN ('Low Risk', 'Medium Risk', 'High Risk')),
  risk_score numeric(5,2) NOT NULL CHECK (risk_score BETWEEN 0 AND 100),
  reasons jsonb NOT NULL DEFAULT '[]'::jsonb,
  indicators jsonb NOT NULL DEFAULT '{}'::jsonb,
  recommended_intervention text,
  is_demo boolean NOT NULL DEFAULT false,
  demo_batch_id uuid REFERENCES public.demo_data_batches(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (student_id, semester_id, academic_year_id, is_demo)
);

-- 17. faculty_interventions
CREATE TABLE IF NOT EXISTS public.faculty_interventions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  faculty_id uuid NOT NULL REFERENCES public.faculty(id) ON DELETE RESTRICT,
  intervention_type text NOT NULL CHECK (intervention_type IN ('Counselling', 'Remedial Class', 'Parent Notification', 'Academic Support', 'Other')),
  reason text NOT NULL,
  action_taken text NOT NULL,
  follow_up_date date,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Completed')),
  remarks text,
  is_demo boolean NOT NULL DEFAULT false,
  demo_batch_id uuid REFERENCES public.demo_data_batches(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 18. notifications (tracks Resend email delivery & in-app alerts)
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  recipient_email text NOT NULL,
  assignment_id uuid REFERENCES public.faculty_assignments(id) ON DELETE SET NULL,
  subject text NOT NULL,
  body text NOT NULL,
  channel text NOT NULL DEFAULT 'email' CHECK (channel IN ('email', 'in_app')),
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Sent', 'Failed')),
  provider_message_id text,
  error_message text,
  sent_at timestamptz,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 19. audit_logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role text,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id text,
  previous_values jsonb,
  updated_values jsonb,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- Indexes for query performance
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_students_usn ON public.students(usn);
CREATE INDEX IF NOT EXISTS idx_students_section_sem ON public.students(section_id, current_semester, is_demo);
CREATE INDEX IF NOT EXISTS idx_faculty_assignments_faculty ON public.faculty_assignments(faculty_id, status);
CREATE INDEX IF NOT EXISTS idx_faculty_assignments_lookup ON public.faculty_assignments(academic_year_id, semester_id, section_id);
CREATE INDEX IF NOT EXISTS idx_subject_records_student ON public.student_subject_records(student_id, semester_id, is_demo);
CREATE INDEX IF NOT EXISTS idx_subject_records_submission ON public.student_subject_records(submission_id);
CREATE INDEX IF NOT EXISTS idx_academic_records_student ON public.student_academic_records(student_id, semester_id, is_demo);
CREATE INDEX IF NOT EXISTS idx_predictions_risk ON public.performance_predictions(risk_level, semester_id, is_demo);
CREATE INDEX IF NOT EXISTS idx_interventions_faculty ON public.faculty_interventions(faculty_id, status);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON public.notifications(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- ============================================================================
-- Attach updated_at triggers to all tables
-- ============================================================================
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'departments',
    'profiles',
    'academic_years',
    'semesters',
    'sections',
    'demo_data_batches',
    'students',
    'subjects',
    'subject_credits',
    'faculty',
    'faculty_assignments',
    'academic_submissions',
    'academic_approvals',
    'student_academic_records',
    'student_subject_records',
    'performance_predictions',
    'faculty_interventions',
    'notifications',
    'audit_logs'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      tbl,
      tbl
    );
  END LOOP;
END $$;

-- ============================================================================
-- Initial Institutional Configuration (RYMEC CSE — No fabricated academic data)
-- ============================================================================
INSERT INTO public.departments (code, name, college_name, college_short_name, university, scheme)
VALUES (
  'CSE',
  'Computer Science and Engineering',
  'Rao Bahadur Y Mahabaleshwarappa Engineering College',
  'RYMEC',
  'VTU',
  '2022 Scheme'
)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.academic_years (department_id, year_label, is_current, is_active)
SELECT id, '2025–26', true, true
FROM public.departments
WHERE code = 'CSE'
ON CONFLICT (department_id, year_label) DO NOTHING;

INSERT INTO public.sections (department_id, name, is_active)
SELECT d.id, s.name, true
FROM public.departments d
CROSS JOIN (VALUES ('A'), ('B'), ('C')) AS s(name)
WHERE d.code = 'CSE'
ON CONFLICT (department_id, name) DO NOTHING;

INSERT INTO public.semesters (department_id, semester_number, label, is_active)
SELECT d.id, g.num, 'Semester ' || g.num, true
FROM public.departments d
CROSS JOIN generate_series(1, 8) AS g(num)
WHERE d.code = 'CSE'
ON CONFLICT (department_id, semester_number) DO NOTHING;

-- <<< END 0001_initial_schema.sql <<<

-- >>> BEGIN 0002_rls_policies.sql >>>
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

-- <<< END 0002_rls_policies.sql <<<

-- >>> BEGIN 0003_phase3_rbac_hardening.sql >>>
-- ============================================================================
-- SmartEdu — Migration 0003: Phase 3 RBAC Hardening & Self-Escalation Guards
-- ============================================================================

-- 1. Prevent users from changing their own role, active status, or department
CREATE OR REPLACE FUNCTION public.prevent_profile_privilege_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Allow superuser / SQL Editor / service_role migrations
  IF current_setting('role', true) IN ('postgres', 'service_role', 'supabase_admin') THEN
    RETURN NEW;
  END IF;

  -- On UPDATE: only HOD may change role, is_active, or department_id
  IF TG_OP = 'UPDATE' THEN
    IF NOT public.is_hod() THEN
      IF NEW.role IS DISTINCT FROM OLD.role THEN
        RAISE EXCEPTION 'Security violation: users cannot change their own role.';
      END IF;
      IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
        RAISE EXCEPTION 'Security violation: users cannot change their own active status.';
      END IF;
      IF NEW.department_id IS DISTINCT FROM OLD.department_id THEN
        RAISE EXCEPTION 'Security violation: users cannot change their own department.';
      END IF;
    END IF;
  END IF;

  -- On INSERT: block self-registration of privileged roles from client context
  IF TG_OP = 'INSERT' THEN
    IF NEW.role IN ('hod', 'admin') AND NOT public.is_hod() THEN
      RAISE EXCEPTION 'Security violation: only HOD or server-side provisioning can create privileged roles.';
    END IF;
    IF NEW.role = 'faculty' AND NOT public.is_hod_or_admin() THEN
      RAISE EXCEPTION 'Security violation: only HOD or Admin can provision faculty accounts.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_profile_privilege_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_profile_privilege_escalation
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_profile_privilege_escalation();

-- 2. Allow authenticated users to update their own display name (role/status protected by trigger)
DROP POLICY IF EXISTS "Users can update own display name" ON public.profiles;
CREATE POLICY "Users can update own display name"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- 3. Ensure faculty cannot read other faculty members' notifications
DROP POLICY IF EXISTS "Users read own notifications; HOD reads all" ON public.notifications;
CREATE POLICY "Users read own notifications; HOD reads all"
  ON public.notifications FOR SELECT TO authenticated
  USING (recipient_profile_id = auth.uid() OR public.is_hod());

-- <<< END 0003_phase3_rbac_hardening.sql <<<

-- >>> BEGIN 0004_phase4_academic_management.sql >>>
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

-- <<< END 0004_phase4_academic_management.sql <<<

-- >>> BEGIN 0005_phase5_academic_records.sql >>>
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

-- <<< END 0005_phase5_academic_records.sql <<<

-- >>> BEGIN 0006_phase6_analytics_risk.sql >>>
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

-- <<< END 0006_phase6_analytics_risk.sql <<<

-- >>> BEGIN 0007_phase6_prediction_details.sql >>>
-- ============================================================================
-- SmartEdu — Migration 0007: Phase 6 Prediction Date & Calculation Details
-- ============================================================================

ALTER TABLE public.performance_predictions
  ADD COLUMN IF NOT EXISTS prediction_date timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS calculation_details jsonb NOT NULL DEFAULT '{}'::jsonb;

-- <<< END 0007_phase6_prediction_details.sql <<<

-- >>> BEGIN 0008_phase7_interventions_reports.sql >>>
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

-- <<< END 0008_phase7_interventions_reports.sql <<<

-- >>> BEGIN 0009_phase8_notifications_email.sql >>>
-- ============================================================================
-- SmartEdu — Migration 0009: Phase 8 In-App Notifications & Resend Email Logs
-- ============================================================================

-- 1. Extend notifications for rich in-app notifications
ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS notification_type text NOT NULL DEFAULT 'system',
  ADD COLUMN IF NOT EXISTS related_record_id uuid,
  ADD COLUMN IF NOT EXISTS related_route text,
  ADD COLUMN IF NOT EXISTS is_read boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS read_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_notifications_recipient_unread
  ON public.notifications(recipient_profile_id, is_read, created_at DESC);

-- 2. email_notifications (tracks Resend email delivery with idempotency)
CREATE TABLE IF NOT EXISTS public.email_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  faculty_id uuid REFERENCES public.faculty(id) ON DELETE SET NULL,
  recipient_profile_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  assignment_id uuid REFERENCES public.faculty_assignments(id) ON DELETE SET NULL,
  recipient_email text NOT NULL,
  email_subject text NOT NULL,
  email_body text NOT NULL,
  email_status text NOT NULL DEFAULT 'Pending'
    CHECK (email_status IN ('Pending', 'Processing', 'Sent', 'Failed')),
  provider_message_id text,
  attempt_count integer NOT NULL DEFAULT 0,
  last_attempt_at timestamptz,
  failure_reason text,
  event_key text NOT NULL UNIQUE,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_email_notifications_status
  ON public.email_notifications(email_status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_notifications_assignment
  ON public.email_notifications(assignment_id);

DROP TRIGGER IF EXISTS trg_email_notifications_updated_at ON public.email_notifications;
CREATE TRIGGER trg_email_notifications_updated_at
  BEFORE UPDATE ON public.email_notifications
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. email_delivery_attempts (audit each Resend attempt)
CREATE TABLE IF NOT EXISTS public.email_delivery_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email_notification_id uuid NOT NULL REFERENCES public.email_notifications(id) ON DELETE CASCADE,
  attempt_number integer NOT NULL,
  status text NOT NULL CHECK (status IN ('Processing', 'Sent', 'Failed')),
  provider_message_id text,
  error_message text,
  attempted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_email_attempts_parent
  ON public.email_delivery_attempts(email_notification_id, attempt_number DESC);

-- 4. RLS Policies
ALTER TABLE public.email_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_delivery_attempts ENABLE ROW LEVEL SECURITY;

-- notifications: users can mark only their own notifications as read or delete their own
DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications"
  ON public.notifications FOR UPDATE TO authenticated
  USING (recipient_profile_id = auth.uid())
  WITH CHECK (recipient_profile_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own notifications" ON public.notifications;
CREATE POLICY "Users can delete own notifications"
  ON public.notifications FOR DELETE TO authenticated
  USING (recipient_profile_id = auth.uid());

-- email_notifications: HOD reads all; Faculty reads only their own
DROP POLICY IF EXISTS "HOD reads all email_notifications; Faculty reads own" ON public.email_notifications;
CREATE POLICY "HOD reads all email_notifications; Faculty reads own"
  ON public.email_notifications FOR SELECT TO authenticated
  USING (public.is_hod() OR recipient_profile_id = auth.uid());

-- email_delivery_attempts: HOD reads all; Faculty reads own
DROP POLICY IF EXISTS "HOD reads all email_delivery_attempts; Faculty reads own" ON public.email_delivery_attempts;
CREATE POLICY "HOD reads all email_delivery_attempts; Faculty reads own"
  ON public.email_delivery_attempts FOR SELECT TO authenticated
  USING (
    public.is_hod()
    OR EXISTS (
      SELECT 1 FROM public.email_notifications en
      WHERE en.id = email_notification_id
        AND en.recipient_profile_id = auth.uid()
    )
  );

-- <<< END 0009_phase8_notifications_email.sql <<<

-- >>> BEGIN 0010_phase9_demo_data_rls.sql >>>
-- ============================================================================
-- SmartEdu — Migration 0010: Phase 9 Isolated Demo Data RLS for Admin
-- ============================================================================

-- Allow Admin to manage ONLY isolated demo rows (is_demo = true) without
-- granting access to modify or delete real academic records (is_demo = false).

DROP POLICY IF EXISTS "Admin can manage demo student_academic_records" ON public.student_academic_records;
CREATE POLICY "Admin can manage demo student_academic_records"
  ON public.student_academic_records FOR ALL TO authenticated
  USING (public.is_hod_or_admin() AND is_demo = true)
  WITH CHECK (public.is_hod_or_admin() AND is_demo = true);

DROP POLICY IF EXISTS "Admin can manage demo student_subject_records" ON public.student_subject_records;
CREATE POLICY "Admin can manage demo student_subject_records"
  ON public.student_subject_records FOR ALL TO authenticated
  USING (public.is_hod_or_admin() AND is_demo = true)
  WITH CHECK (public.is_hod_or_admin() AND is_demo = true);

DROP POLICY IF EXISTS "Admin can manage demo performance_predictions" ON public.performance_predictions;
CREATE POLICY "Admin can manage demo performance_predictions"
  ON public.performance_predictions FOR ALL TO authenticated
  USING (public.is_hod_or_admin() AND is_demo = true)
  WITH CHECK (public.is_hod_or_admin() AND is_demo = true);

-- <<< END 0010_phase9_demo_data_rls.sql <<<

-- >>> BEGIN 0011_seed_rymec_3sem_students.sql >>>
-- ============================================================================
-- SmartEdu — Migration 0011: Official RYMEC III Sem CSE Student List (2025-26)
-- Sections A (59), B (58), C (33) = 150 Students
-- ============================================================================

INSERT INTO public.admission_batches (department_id, batch_label, admission_year, is_active)
SELECT id, '2024–25', 2024, true
FROM public.departments
WHERE code = 'CSE'
ON CONFLICT (department_id, batch_label) DO NOTHING;

WITH raw_students (usn, full_name, section_name, current_semester, admission_year, academic_batch, academic_year_label, academic_status) AS (
VALUES
  ('3VC24CS001', 'A S SWATHI', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS002', 'ABDUL KHADEER BASHA', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS003', 'ABHISHEK', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS004', 'AFSANA', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS005', 'AISHWARYA', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS012', 'ANKITHA B', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS013', 'ANKITHA R', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS014', 'ANUSHA H K', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS015', 'ARUNDHATHI M', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS016', 'AVINASH REDDY', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS017', 'B AKSHAYA', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS025', 'BHUMIKA', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS026', 'BINDU A', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS027', 'C NETRAVATI', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS028', 'C THEJASWINI', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS035', 'DEVARAJ', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS036', 'DHRUVIKA V', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS037', 'E NIKHIL', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS038', 'EESHA DEVI B', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS039', 'FARHEEN NAAZ N', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS045', 'GURUSWAMY', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS047', 'HAGARI GADDE KRISHNA', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS048', 'HARINI', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS049', 'ISMAIL ZABIULLA S', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS056', 'K SHRUTHI REDDY', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS058', 'K VENU GOPAL', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS059', 'KALYANI', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS060', 'KARTHIK G DONNI', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS066', 'KIRAN T', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS068', 'KOUSHALLYABAYI', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS070', 'LATHA B N', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS071', 'M E AKASH BANAKARA', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS072', 'M ERAMMA', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS073', 'M L KARTHIK', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS080', 'MEENA KUMARI', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS082', 'MEHR NAZ P', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS083', 'MEHREEN ZAARA', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS085', 'MOHAMMED SHAHID', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS086', 'MUJAHEED HUSSAIN', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS087', 'MULLA MOAHAMMED AREEBUDDIN', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS092', 'NEELIMA S M', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS095', 'PAVANKUMAR N', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS096', 'PAVITHRA R', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS097', 'POOJA', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS098', 'PRAGATHI M', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS099', 'PRAVYKYA K', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS100', 'R LEKHAN', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS107', 'RANJITHA M B', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS108', 'RANJITHA S K', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS109', 'REDDYMASI RAKSHITHA', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS110', 'RODNEY AARON BOON', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS112', 'S N DIVYASHRI', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS116', 'SANGEETHA BIRAJANAVAR', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS120', 'SANJANA K', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS128', 'SNEHA K', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS137', 'T ANUPAMA REDDY', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS138', 'T HIMA BINDU CHOWDARY', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS139', 'T M SPOORTHI', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS147', 'VAISHNAVI', 'A', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS006', 'AJAY K H', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS007', 'AKSHAY G', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS008', 'AKSHAY KUMAR M', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS009', 'ALIYA TABASSUM', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS010', 'AMARANATHA H', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS018', 'B KISHOR KUMAR REDDY', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS019', 'B MAZID MAQBUL', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS020', 'B RAMYA', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS021', 'B VEERENDRA', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS022', 'B VEERESHA', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS023', 'BASAVARAJ', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS029', 'CHAITRA KOTAGI', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS030', 'CHANDBEE', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS031', 'CHARANJIT PATIL', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS032', 'CHINTANA', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS033', 'D BHARGAVA REDDY', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS034', 'DARSHAN', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS040', 'G H SWAPNA', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS042', 'GADILINGA D', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS043', 'GANESH G', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS044', 'GURUNATH DHANNU CHAVAN', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS046', 'H VISHWAPRASAD', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS050', 'K A BHARGAVI', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS052', 'K BHASKAR', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS053', 'K KEDARANATHA', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS054', 'K NANDINI', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS055', 'K RADHIKA', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS057', 'K V TANUSHREE', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS061', 'KAVERI BALI', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS062', 'KAVYA D', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS063', 'KAVYA K', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS064', 'KEERTHANA SHETTY', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS065', 'KEERTHI ARALI', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS069', 'LAKSHMANA S', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS074', 'M P VIJAYAKUMARI', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS076', 'MALLIKA', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS078', 'MANYA B S', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS079', 'MASUL MOHAMMED', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS081', 'MEGHAMALA G', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS088', 'NAGA GANESH ROHIT EMANI', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS089', 'NAGENDRAREDDY', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS091', 'NANDISH NAYAKA', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS093', 'NORA PURVA TUKARAM', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS094', 'P Y RAMEEJA BEGUM', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS101', 'R NANDANA GOUDA', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS102', 'RACHANA S GHATGE', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS103', 'RADHIKA S KALAKAPUR', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS104', 'RAJESH B', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS105', 'RAKSHITHA V', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS106', 'RANJEETA VEERABADRAPPA BORANNAVAR', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS113', 'S SUMANTH', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS114', 'SAGAR B N', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS115', 'SAGAR PATIL S', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS118', 'SANJANA G M', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS119', 'SANJANA J G', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS121', 'SANJANA M T', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS126', 'SHARANABASAVA', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS134', 'SUDHARSHAN A G', 'B', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS011', 'AMBIKA', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS024', 'BHARATH C S', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS041', 'G MANJU PRIYA', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS051', 'K B PRAKASH', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS067', 'KISHOR KUMAR S P', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS075', 'MAHIMA SHARON', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS077', 'MAMATHA', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS084', 'MOHAMMED BARIDH', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS090', 'NANDINI J T', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS111', 'RUCHITA YADAV M', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS117', 'SANJANA', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS123', 'SHAILAJA PRASHANT KUMAR PATTANASHETTAR', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS124', 'SHALAM MOHAMMED AFSAL', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS125', 'SHARANA BASAVARAJ', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS127', 'SIDDHARTH PARAMESH CHIKKALLI', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS129', 'SONU Y', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS130', 'SOWJANYA U', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS131', 'SREEKUMAR KOLACHALAM', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS132', 'SRUJANA', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS133', 'SUBHASAGOUDA SHANKARGOUDA KARAKANAGOUDRA', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS135', 'SUMANTH GODINAL', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS136', 'SYED FAYAZ', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS140', 'T SARIKA', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS141', 'T SRAVANTHI', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS142', 'TEHSEEN RAHIM', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS143', 'TEJUSHSREE H', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS144', 'V NAGAPHANENDRA', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS145', 'V RASHMI', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS146', 'V VAISHALI', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS148', 'VEERESH MUGALI', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS149', 'VINAY REDDY B', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS150', 'VINUTHA TANGI', 'C', 3, 2024, '2024–25', '2025–26', 'active'),
  ('3VC24CS151', 'YASHWITHA', 'C', 3, 2024, '2024–25', '2025–26', 'active')
),
dept AS (
  SELECT id FROM public.departments WHERE code = 'CSE' LIMIT 1
)
INSERT INTO public.students (
  usn,
  full_name,
  department_id,
  admission_year,
  academic_batch,
  current_semester,
  section_id,
  academic_year_id,
  academic_status,
  is_demo
)
SELECT
  r.usn,
  r.full_name,
  dept.id,
  r.admission_year,
  r.academic_batch,
  r.current_semester,
  sec.id,
  ay.id,
  r.academic_status,
  false
FROM raw_students r
CROSS JOIN dept
JOIN public.sections sec ON sec.department_id = dept.id AND sec.name = r.section_name
LEFT JOIN public.academic_years ay ON ay.department_id = dept.id AND ay.year_label = '2025–26'
ON CONFLICT (usn) DO UPDATE SET
  full_name = EXCLUDED.full_name,
  current_semester = EXCLUDED.current_semester,
  section_id = EXCLUDED.section_id,
  academic_batch = EXCLUDED.academic_batch,
  academic_year_id = EXCLUDED.academic_year_id,
  academic_status = EXCLUDED.academic_status;

-- <<< END 0011_seed_rymec_3sem_students.sql <<<

-- >>> BEGIN 0012_demo_rymec_sem1_to_4.sql >>>
-- ============================================================================
-- SmartEdu — Migration 0012: Semesters 1–4 Demo Academic Data (150 Students)
-- Strictly tagged is_demo = true and linked to demo_data_batches.
-- Deleting the demo batch removes ONLY synthetic academic records, never real students.
-- ============================================================================

DO $$
DECLARE
  v_dept_id uuid;
  v_ay_id uuid;
  v_batch_id uuid;
BEGIN
  SELECT id INTO v_dept_id FROM public.departments WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO v_ay_id FROM public.academic_years WHERE department_id = v_dept_id AND year_label = '2025–26' LIMIT 1;

  -- Create or reuse demo batch
  INSERT INTO public.demo_data_batches (batch_label, description, record_count, is_active)
  VALUES (
    'RYMEC CSE 150 Students — Semesters 1–4 (DEMO DATA)',
    'Synthetic attendance, marks, SGPA, CGPA, and risk records for Semesters 1–4.',
    150,
    true
  )
  RETURNING id INTO v_batch_id;

  -- Ensure configurable sample subjects exist for Semesters 1–4
  INSERT INTO public.subjects (department_id, semester_id, academic_year_id, subject_code, subject_name, scheme, is_active)
  SELECT v_dept_id, sem.id, v_ay_id, s.code, s.name, '2022 Scheme', true
  FROM (VALUES
    (1, 'DEMO101', 'Engineering Mathematics I (Demo)'),
    (1, 'DEMO102', 'Programming in C (Demo)'),
    (2, 'DEMO201', 'Engineering Mathematics II (Demo)'),
    (2, 'DEMO202', 'Python Programming (Demo)'),
    (3, 'DEMO301', 'Data Structures & Applications (Demo)'),
    (3, 'DEMO302', 'Operating Systems (Demo)'),
    (4, 'DEMO401', 'Analysis & Design of Algorithms (Demo)'),
    (4, 'DEMO402', 'Database Management Systems (Demo)')
  ) AS s(sem_num, code, name)
  JOIN public.semesters sem ON sem.department_id = v_dept_id AND sem.semester_number = s.sem_num
  ON CONFLICT (department_id, subject_code, scheme) DO NOTHING;

  INSERT INTO public.subject_credits (subject_id, credits, max_internal_marks, max_assignment_marks, max_external_marks, max_total_marks, passing_marks, min_attendance_pct)
  SELECT sub.id, 4, 50, 0, 50, 100, 40, 75
  FROM public.subjects sub
  WHERE sub.department_id = v_dept_id AND sub.subject_code LIKE 'DEMO%'
  ON CONFLICT (subject_id) DO NOTHING;

  -- Ensure all 150 students exist (if 0011 wasn't run yet, insert them; otherwise update current_semester = 4)
  WITH raw_stu (usn, full_name, sec_name, idx) AS (
    VALUES
  ('3VC24CS001', 'A S SWATHI', 'A', 0),
  ('3VC24CS002', 'ABDUL KHADEER BASHA', 'A', 1),
  ('3VC24CS003', 'ABHISHEK', 'A', 2),
  ('3VC24CS004', 'AFSANA', 'A', 3),
  ('3VC24CS005', 'AISHWARYA', 'A', 4),
  ('3VC24CS012', 'ANKITHA B', 'A', 5),
  ('3VC24CS013', 'ANKITHA R', 'A', 6),
  ('3VC24CS014', 'ANUSHA H K', 'A', 7),
  ('3VC24CS015', 'ARUNDHATHI M', 'A', 8),
  ('3VC24CS016', 'AVINASH REDDY', 'A', 9),
  ('3VC24CS017', 'B AKSHAYA', 'A', 10),
  ('3VC24CS025', 'BHUMIKA', 'A', 11),
  ('3VC24CS026', 'BINDU A', 'A', 12),
  ('3VC24CS027', 'C NETRAVATI', 'A', 13),
  ('3VC24CS028', 'C THEJASWINI', 'A', 14),
  ('3VC24CS035', 'DEVARAJ', 'A', 15),
  ('3VC24CS036', 'DHRUVIKA V', 'A', 16),
  ('3VC24CS037', 'E NIKHIL', 'A', 17),
  ('3VC24CS038', 'EESHA DEVI B', 'A', 18),
  ('3VC24CS039', 'FARHEEN NAAZ N', 'A', 19),
  ('3VC24CS045', 'GURUSWAMY', 'A', 20),
  ('3VC24CS047', 'HAGARI GADDE KRISHNA', 'A', 21),
  ('3VC24CS048', 'HARINI', 'A', 22),
  ('3VC24CS049', 'ISMAIL ZABIULLA S', 'A', 23),
  ('3VC24CS056', 'K SHRUTHI REDDY', 'A', 24),
  ('3VC24CS058', 'K VENU GOPAL', 'A', 25),
  ('3VC24CS059', 'KALYANI', 'A', 26),
  ('3VC24CS060', 'KARTHIK G DONNI', 'A', 27),
  ('3VC24CS066', 'KIRAN T', 'A', 28),
  ('3VC24CS068', 'KOUSHALLYABAYI', 'A', 29),
  ('3VC24CS070', 'LATHA B N', 'A', 30),
  ('3VC24CS071', 'M E AKASH BANAKARA', 'A', 31),
  ('3VC24CS072', 'M ERAMMA', 'A', 32),
  ('3VC24CS073', 'M L KARTHIK', 'A', 33),
  ('3VC24CS080', 'MEENA KUMARI', 'A', 34),
  ('3VC24CS082', 'MEHR NAZ P', 'A', 35),
  ('3VC24CS083', 'MEHREEN ZAARA', 'A', 36),
  ('3VC24CS085', 'MOHAMMED SHAHID', 'A', 37),
  ('3VC24CS086', 'MUJAHEED HUSSAIN', 'A', 38),
  ('3VC24CS087', 'MULLA MOAHAMMED AREEBUDDIN', 'A', 39),
  ('3VC24CS092', 'NEELIMA S M', 'A', 40),
  ('3VC24CS095', 'PAVANKUMAR N', 'A', 41),
  ('3VC24CS096', 'PAVITHRA R', 'A', 42),
  ('3VC24CS097', 'POOJA', 'A', 43),
  ('3VC24CS098', 'PRAGATHI M', 'A', 44),
  ('3VC24CS099', 'PRAVYKYA K', 'A', 45),
  ('3VC24CS100', 'R LEKHAN', 'A', 46),
  ('3VC24CS107', 'RANJITHA M B', 'A', 47),
  ('3VC24CS108', 'RANJITHA S K', 'A', 48),
  ('3VC24CS109', 'REDDYMASI RAKSHITHA', 'A', 49),
  ('3VC24CS110', 'RODNEY AARON BOON', 'A', 50),
  ('3VC24CS112', 'S N DIVYASHRI', 'A', 51),
  ('3VC24CS116', 'SANGEETHA BIRAJANAVAR', 'A', 52),
  ('3VC24CS120', 'SANJANA K', 'A', 53),
  ('3VC24CS128', 'SNEHA K', 'A', 54),
  ('3VC24CS137', 'T ANUPAMA REDDY', 'A', 55),
  ('3VC24CS138', 'T HIMA BINDU CHOWDARY', 'A', 56),
  ('3VC24CS139', 'T M SPOORTHI', 'A', 57),
  ('3VC24CS147', 'VAISHNAVI', 'A', 58),
  ('3VC24CS006', 'AJAY K H', 'B', 59),
  ('3VC24CS007', 'AKSHAY G', 'B', 60),
  ('3VC24CS008', 'AKSHAY KUMAR M', 'B', 61),
  ('3VC24CS009', 'ALIYA TABASSUM', 'B', 62),
  ('3VC24CS010', 'AMARANATHA H', 'B', 63),
  ('3VC24CS018', 'B KISHOR KUMAR REDDY', 'B', 64),
  ('3VC24CS019', 'B MAZID MAQBUL', 'B', 65),
  ('3VC24CS020', 'B RAMYA', 'B', 66),
  ('3VC24CS021', 'B VEERENDRA', 'B', 67),
  ('3VC24CS022', 'B VEERESHA', 'B', 68),
  ('3VC24CS023', 'BASAVARAJ', 'B', 69),
  ('3VC24CS029', 'CHAITRA KOTAGI', 'B', 70),
  ('3VC24CS030', 'CHANDBEE', 'B', 71),
  ('3VC24CS031', 'CHARANJIT PATIL', 'B', 72),
  ('3VC24CS032', 'CHINTANA', 'B', 73),
  ('3VC24CS033', 'D BHARGAVA REDDY', 'B', 74),
  ('3VC24CS034', 'DARSHAN', 'B', 75),
  ('3VC24CS040', 'G H SWAPNA', 'B', 76),
  ('3VC24CS042', 'GADILINGA D', 'B', 77),
  ('3VC24CS043', 'GANESH G', 'B', 78),
  ('3VC24CS044', 'GURUNATH DHANNU CHAVAN', 'B', 79),
  ('3VC24CS046', 'H VISHWAPRASAD', 'B', 80),
  ('3VC24CS050', 'K A BHARGAVI', 'B', 81),
  ('3VC24CS052', 'K BHASKAR', 'B', 82),
  ('3VC24CS053', 'K KEDARANATHA', 'B', 83),
  ('3VC24CS054', 'K NANDINI', 'B', 84),
  ('3VC24CS055', 'K RADHIKA', 'B', 85),
  ('3VC24CS057', 'K V TANUSHREE', 'B', 86),
  ('3VC24CS061', 'KAVERI BALI', 'B', 87),
  ('3VC24CS062', 'KAVYA D', 'B', 88),
  ('3VC24CS063', 'KAVYA K', 'B', 89),
  ('3VC24CS064', 'KEERTHANA SHETTY', 'B', 90),
  ('3VC24CS065', 'KEERTHI ARALI', 'B', 91),
  ('3VC24CS069', 'LAKSHMANA S', 'B', 92),
  ('3VC24CS074', 'M P VIJAYAKUMARI', 'B', 93),
  ('3VC24CS076', 'MALLIKA', 'B', 94),
  ('3VC24CS078', 'MANYA B S', 'B', 95),
  ('3VC24CS079', 'MASUL MOHAMMED', 'B', 96),
  ('3VC24CS081', 'MEGHAMALA G', 'B', 97),
  ('3VC24CS088', 'NAGA GANESH ROHIT EMANI', 'B', 98),
  ('3VC24CS089', 'NAGENDRAREDDY', 'B', 99),
  ('3VC24CS091', 'NANDISH NAYAKA', 'B', 100),
  ('3VC24CS093', 'NORA PURVA TUKARAM', 'B', 101),
  ('3VC24CS094', 'P Y RAMEEJA BEGUM', 'B', 102),
  ('3VC24CS101', 'R NANDANA GOUDA', 'B', 103),
  ('3VC24CS102', 'RACHANA S GHATGE', 'B', 104),
  ('3VC24CS103', 'RADHIKA S KALAKAPUR', 'B', 105),
  ('3VC24CS104', 'RAJESH B', 'B', 106),
  ('3VC24CS105', 'RAKSHITHA V', 'B', 107),
  ('3VC24CS106', 'RANJEETA VEERABADRAPPA BORANNAVAR', 'B', 108),
  ('3VC24CS113', 'S SUMANTH', 'B', 109),
  ('3VC24CS114', 'SAGAR B N', 'B', 110),
  ('3VC24CS115', 'SAGAR PATIL S', 'B', 111),
  ('3VC24CS118', 'SANJANA G M', 'B', 112),
  ('3VC24CS119', 'SANJANA J G', 'B', 113),
  ('3VC24CS121', 'SANJANA M T', 'B', 114),
  ('3VC24CS126', 'SHARANABASAVA', 'B', 115),
  ('3VC24CS134', 'SUDHARSHAN A G', 'B', 116),
  ('3VC24CS011', 'AMBIKA', 'C', 117),
  ('3VC24CS024', 'BHARATH C S', 'C', 118),
  ('3VC24CS041', 'G MANJU PRIYA', 'C', 119),
  ('3VC24CS051', 'K B PRAKASH', 'C', 120),
  ('3VC24CS067', 'KISHOR KUMAR S P', 'C', 121),
  ('3VC24CS075', 'MAHIMA SHARON', 'C', 122),
  ('3VC24CS077', 'MAMATHA', 'C', 123),
  ('3VC24CS084', 'MOHAMMED BARIDH', 'C', 124),
  ('3VC24CS090', 'NANDINI J T', 'C', 125),
  ('3VC24CS111', 'RUCHITA YADAV M', 'C', 126),
  ('3VC24CS117', 'SANJANA', 'C', 127),
  ('3VC24CS123', 'SHAILAJA PRASHANT KUMAR PATTANASHETTAR', 'C', 128),
  ('3VC24CS124', 'SHALAM MOHAMMED AFSAL', 'C', 129),
  ('3VC24CS125', 'SHARANA BASAVARAJ', 'C', 130),
  ('3VC24CS127', 'SIDDHARTH PARAMESH CHIKKALLI', 'C', 131),
  ('3VC24CS129', 'SONU Y', 'C', 132),
  ('3VC24CS130', 'SOWJANYA U', 'C', 133),
  ('3VC24CS131', 'SREEKUMAR KOLACHALAM', 'C', 134),
  ('3VC24CS132', 'SRUJANA', 'C', 135),
  ('3VC24CS133', 'SUBHASAGOUDA SHANKARGOUDA KARAKANAGOUDRA', 'C', 136),
  ('3VC24CS135', 'SUMANTH GODINAL', 'C', 137),
  ('3VC24CS136', 'SYED FAYAZ', 'C', 138),
  ('3VC24CS140', 'T SARIKA', 'C', 139),
  ('3VC24CS141', 'T SRAVANTHI', 'C', 140),
  ('3VC24CS142', 'TEHSEEN RAHIM', 'C', 141),
  ('3VC24CS143', 'TEJUSHSREE H', 'C', 142),
  ('3VC24CS144', 'V NAGAPHANENDRA', 'C', 143),
  ('3VC24CS145', 'V RASHMI', 'C', 144),
  ('3VC24CS146', 'V VAISHALI', 'C', 145),
  ('3VC24CS148', 'VEERESH MUGALI', 'C', 146),
  ('3VC24CS149', 'VINAY REDDY B', 'C', 147),
  ('3VC24CS150', 'VINUTHA TANGI', 'C', 148),
  ('3VC24CS151', 'YASHWITHA', 'C', 149)
  )
  INSERT INTO public.students (usn, full_name, department_id, admission_year, academic_batch, current_semester, section_id, academic_year_id, academic_status, is_demo)
  SELECT
    r.usn,
    r.full_name,
    v_dept_id,
    2024,
    '2024–25',
    4,
    sec.id,
    v_ay_id,
    'active',
    false
  FROM raw_stu r
  JOIN public.sections sec ON sec.department_id = v_dept_id AND sec.name = r.sec_name
  ON CONFLICT (usn) DO UPDATE SET current_semester = 4;

  -- Generate synthetic Semesters 1–4 subject records (is_demo = true)
  INSERT INTO public.student_subject_records (
    student_id, academic_year_id, semester_id, section_id, subject_id,
    classes_conducted, classes_attended, classes_absent, attendance_percentage,
    internal_marks, assignment_marks, external_marks, total_marks,
    result_status, is_backlog, is_approved, is_demo, demo_batch_id
  )
  SELECT
    st.id,
    v_ay_id,
    sem.id,
    st.section_id,
    sub.id,
    40,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 26 WHEN (hashtext(st.usn) % 3) = 0 THEN 32 ELSE 37 END,
    40 - CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 26 WHEN (hashtext(st.usn) % 3) = 0 THEN 32 ELSE 37 END,
    ROUND(((CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 26 WHEN (hashtext(st.usn) % 3) = 0 THEN 32 ELSE 37 END)::numeric / 40) * 100, 2),
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 20 WHEN (hashtext(st.usn) % 3) = 0 THEN 33 ELSE 44 END,
    0,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 16 WHEN (hashtext(st.usn) % 3) = 0 THEN 31 ELSE 43 END,
    (CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 20 WHEN (hashtext(st.usn) % 3) = 0 THEN 33 ELSE 44 END)
      + (CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 16 WHEN (hashtext(st.usn) % 3) = 0 THEN 31 ELSE 43 END),
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 'fail' ELSE 'pass' END,
    ((hashtext(st.usn) % 5) = 0),
    true,
    true,
    v_batch_id
  FROM public.students st
  JOIN public.semesters sem ON sem.department_id = v_dept_id AND sem.semester_number BETWEEN 1 AND 4
  JOIN public.subjects sub ON sub.semester_id = sem.id AND sub.subject_code LIKE 'DEMO%'
  WHERE st.department_id = v_dept_id
  ON CONFLICT (student_id, subject_id, semester_id, academic_year_id, is_demo) DO NOTHING;

  -- Generate synthetic Semesters 1–4 academic summaries (is_demo = true)
  INSERT INTO public.student_academic_records (
    student_id, academic_year_id, semester_id, section_id,
    sgpa, cgpa, avg_attendance, backlog_count,
    total_credits_registered, total_credits_earned,
    is_approved, is_demo, demo_batch_id
  )
  SELECT
    st.id,
    v_ay_id,
    sem.id,
    st.section_id,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 5.40 WHEN (hashtext(st.usn) % 3) = 0 THEN 7.35 ELSE 8.85 END,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 5.55 WHEN (hashtext(st.usn) % 3) = 0 THEN 7.40 ELSE 8.90 END,
    ROUND(((CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 26 WHEN (hashtext(st.usn) % 3) = 0 THEN 32 ELSE 37 END)::numeric / 40) * 100, 2),
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 2 ELSE 0 END,
    8,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 4 ELSE 8 END,
    true,
    true,
    v_batch_id
  FROM public.students st
  JOIN public.semesters sem ON sem.department_id = v_dept_id AND sem.semester_number BETWEEN 1 AND 4
  WHERE st.department_id = v_dept_id
  ON CONFLICT (student_id, semester_id, academic_year_id, is_demo) DO NOTHING;

  -- Generate synthetic Risk Predictions for Sem 4 (is_demo = true)
  INSERT INTO public.performance_predictions (
    student_id, academic_year_id, semester_id,
    performance_category, risk_level, risk_score,
    reasons, indicators, recommended_intervention,
    is_demo, demo_batch_id
  )
  SELECT
    st.id,
    v_ay_id,
    sem.id,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 'At Risk' WHEN (hashtext(st.usn) % 3) = 0 THEN 'Good' ELSE 'Excellent' END,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 'High Risk' WHEN (hashtext(st.usn) % 3) = 0 THEN 'Medium Risk' ELSE 'Low Risk' END,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 75 WHEN (hashtext(st.usn) % 3) = 0 THEN 35 ELSE 0 END,
    CASE WHEN (hashtext(st.usn) % 5) = 0
      THEN '["Critical attendance (65% < 65%).", "2 active backlog(s) recorded."]'::jsonb
      ELSE '["Meets configured institutional thresholds."]'::jsonb
    END,
    jsonb_build_object(
      'sgpa', CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 5.40 WHEN (hashtext(st.usn) % 3) = 0 THEN 7.35 ELSE 8.85 END,
      'avg_attendance', ROUND(((CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 26 WHEN (hashtext(st.usn) % 3) = 0 THEN 32 ELSE 37 END)::numeric / 40) * 100, 2),
      'backlog_count', CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 2 ELSE 0 END
    ),
    CASE WHEN (hashtext(st.usn) % 5) = 0
      THEN 'Schedule immediate faculty counselling and remedial classes.'
      ELSE 'Continue regular academic monitoring.'
    END,
    true,
    v_batch_id
  FROM public.students st
  JOIN public.semesters sem ON sem.department_id = v_dept_id AND sem.semester_number = 4
  WHERE st.department_id = v_dept_id
  ON CONFLICT (student_id, semester_id, academic_year_id, is_demo) DO NOTHING;
END $$;

-- <<< END 0012_demo_rymec_sem1_to_4.sql <<<

-- Reload PostgREST schema cache so API sees all new tables immediately
NOTIFY pgrst, 'reload schema';
