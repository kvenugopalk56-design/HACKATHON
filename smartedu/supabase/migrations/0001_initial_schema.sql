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
