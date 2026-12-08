export interface DepartmentRow {
  id: string
  code: string
  name: string
  college_name: string
  college_short_name: string
  university: string
  scheme: string
  usn_pattern: string
  contact_email: string | null
}

export interface AcademicYearRow {
  id: string
  department_id: string
  year_label: string
  is_current: boolean
  is_active: boolean
}

export interface SemesterRow {
  id: string
  department_id: string
  semester_number: number
  label: string
  is_active: boolean
}

export interface SectionRow {
  id: string
  department_id: string
  name: string
  is_active: boolean
}

export interface AdmissionBatchRow {
  id: string
  department_id: string
  batch_label: string
  admission_year: number
  is_active: boolean
}

export interface StudentRow {
  id: string
  usn: string
  full_name: string
  department_id: string
  admission_year: number
  academic_batch: string
  current_semester: number
  section_id: string
  academic_year_id: string | null
  academic_status: 'active' | 'inactive' | 'graduated' | 'dropped'
  email: string | null
  is_demo: boolean
  created_at: string
  sections?: { name: string } | null
  academic_years?: { year_label: string } | null
  departments?: { code: string; name: string } | null
}

export interface FacultyRow {
  id: string
  profile_id: string | null
  faculty_code: string
  full_name: string
  official_email: string
  department_id: string
  designation: string
  account_status: 'active' | 'inactive'
  created_at: string
  departments?: { code: string; name: string } | null
}

export interface SubjectCreditRow {
  id: string
  subject_id: string
  credits: number
  max_internal_marks: number
  max_assignment_marks: number
  max_external_marks: number
  max_total_marks: number
  passing_marks: number
  min_attendance_pct: number
}

export interface SubjectRow {
  id: string
  department_id: string
  semester_id: string
  academic_year_id: string | null
  subject_code: string
  subject_name: string
  scheme: string
  is_elective: boolean
  is_active: boolean
  semesters?: { semester_number: number; label: string } | null
  academic_years?: { year_label: string } | null
  subject_credits?: SubjectCreditRow | SubjectCreditRow[] | null
}

export interface FacultyAssignmentRow {
  id: string
  faculty_id: string
  subject_id: string
  semester_id: string
  section_id: string
  academic_year_id: string
  assigned_by: string | null
  assignment_date: string
  status: 'active' | 'inactive' | 'completed'
  created_at: string
  faculty?: { faculty_code: string; full_name: string; official_email: string; profile_id: string | null } | null
  subjects?: { subject_code: string; subject_name: string } | null
  semesters?: { semester_number: number; label: string } | null
  sections?: { name: string } | null
  academic_years?: { year_label: string } | null
}
