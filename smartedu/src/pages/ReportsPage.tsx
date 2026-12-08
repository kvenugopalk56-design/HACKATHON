import { useCallback, useEffect, useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import { AlertCircle, Download, FileSpreadsheet, FileText, Loader2, Search } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { COLLEGE_CONFIG } from '@/config/college'
import { useAuth } from '@/context/AuthContext'
import { recordAuditLog } from '@/lib/audit'
import { generatePdfReport } from '@/lib/pdfReport'
import { supabase } from '@/lib/supabase'
import type { AcademicYearRow, SectionRow } from '@/types/academic'

type ReportType =
  | 'student_academic'
  | 'attendance'
  | 'subject_marks'
  | 'backlogs'
  | 'risk_predictions'
  | 'interventions'
  | 'faculty_assignments'

export function ReportsPage() {
  const { user } = useAuth()
  const role = user?.role ?? 'faculty'

  const [reportType, setReportType] = useState<ReportType>('student_academic')
  const [years, setYears] = useState<AcademicYearRow[]>([])
  const [sections, setSections] = useState<SectionRow[]>([])

  const [filterYear, setFilterYear] = useState('all')
  const [filterSem, setFilterSem] = useState('all')
  const [filterSection, setFilterSection] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')

  const [acadRows, setAcadRows] = useState<Record<string, unknown>[]>([])
  const [subRows, setSubRows] = useState<Record<string, unknown>[]>([])
  const [riskRows, setRiskRows] = useState<Record<string, unknown>[]>([])
  const [intRows, setIntRows] = useState<Record<string, unknown>[]>([])
  const [assignRows, setAssignRows] = useState<Record<string, unknown>[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)

    const [yrRes, secRes, acadRes, subRes, riskRes, intRes, assignRes] = await Promise.all([
      supabase.from('academic_years').select('*').order('year_label', { ascending: false }),
      supabase.from('sections').select('*').order('name'),
      supabase
        .from('student_academic_records')
        .select(
          '*, students(usn, full_name), semesters(semester_number, label), sections(name), academic_years(year_label)',
        )
        .eq('is_approved', true)
        .eq('is_demo', false),
      supabase
        .from('student_subject_records')
        .select(
          '*, students(usn, full_name), subjects(subject_code, subject_name), semesters(semester_number, label), sections(name)',
        )
        .eq('is_approved', true)
        .eq('is_demo', false),
      role === 'admin'
        ? Promise.resolve({ data: [] })
        : supabase
            .from('performance_predictions')
            .select('*, students(usn, full_name, section_id), semesters(semester_number, label)')
            .eq('is_demo', false),
      role === 'admin'
        ? Promise.resolve({ data: [] })
        : supabase
            .from('faculty_interventions')
            .select(
              '*, students(usn, full_name), faculty(full_name), semesters(semester_number, label), sections(name)',
            )
            .eq('is_demo', false),
      supabase
        .from('faculty_assignments')
        .select(
          '*, faculty(faculty_code, full_name), subjects(subject_code, subject_name), semesters(semester_number, label), sections(name), academic_years(year_label)',
        ),
    ])

    if (acadRes.error) setError(acadRes.error.message)

    setYears((yrRes.data as AcademicYearRow[] | null) ?? [])
    setSections((secRes.data as SectionRow[] | null) ?? [])
    setAcadRows((acadRes.data as Record<string, unknown>[] | null) ?? [])
    setSubRows((subRes.data as Record<string, unknown>[] | null) ?? [])
    setRiskRows((riskRes.data as Record<string, unknown>[] | null) ?? [])
    setIntRows((intRes.data as Record<string, unknown>[] | null) ?? [])
    setAssignRows((assignRes.data as Record<string, unknown>[] | null) ?? [])
    setLoading(false)
  }, [role])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const availableReportTypes = useMemo(() => {
    const base: { value: ReportType; label: string }[] = [
      { value: 'student_academic', label: 'Student Academic & SGPA/CGPA Report' },
      { value: 'attendance', label: 'Attendance Report' },
      { value: 'subject_marks', label: 'Subject-wise Marks Report' },
      { value: 'backlogs', label: 'Backlog Report' },
      { value: 'faculty_assignments', label: 'Faculty Assignments Report' },
    ]
    if (role === 'hod' || role === 'faculty') {
      base.push(
        { value: 'risk_predictions', label: 'Academic Risk Prediction Report' },
        { value: 'interventions', label: 'Faculty Intervention Report' },
      )
    }
    return base
  }, [role])

  const previewTable = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const matchesFilters = (r: Record<string, unknown>) => {
      const sem = r.semesters as { semester_number?: number } | null
      const stu = r.students as { usn?: string; full_name?: string; section_id?: string } | null
      const secId = r.section_id ?? stu?.section_id
      if (filterYear !== 'all' && r.academic_year_id && r.academic_year_id !== filterYear) {
        return false
      }
      if (filterSem !== 'all' && String(sem?.semester_number ?? '') !== filterSem) {
        return false
      }
      if (filterSection !== 'all' && secId !== filterSection) {
        return false
      }
      if (q) {
        const usn = String(stu?.usn ?? '').toLowerCase()
        const name = String(stu?.full_name ?? '').toLowerCase()
        if (!usn.includes(q) && !name.includes(q)) return false
      }
      return true
    }

    if (reportType === 'student_academic') {
      const rows = acadRows.filter(matchesFilters).map((r) => {
        const stu = r.students as { usn?: string; full_name?: string } | null
        const sem = r.semesters as { label?: string } | null
        const sec = r.sections as { name?: string } | null
        return [
          stu?.usn ?? '—',
          stu?.full_name ?? '—',
          sem?.label ?? '—',
          sec?.name ?? '—',
          r.avg_attendance != null ? `${r.avg_attendance}%` : 'Not Available',
          r.sgpa != null ? String(r.sgpa) : 'Pending',
          r.cgpa != null ? String(r.cgpa) : 'Not Available',
          Number(r.backlog_count ?? 0),
        ]
      })
      return {
        title: 'Student Academic Performance Report',
        columns: ['USN', 'Student Name', 'Semester', 'Section', 'Attendance', 'SGPA', 'CGPA', 'Backlogs'],
        rows,
      }
    }

    if (reportType === 'attendance') {
      const rows = subRows.filter(matchesFilters).map((r) => {
        const stu = r.students as { usn?: string; full_name?: string } | null
        const sub = r.subjects as { subject_code?: string; subject_name?: string } | null
        const sec = r.sections as { name?: string } | null
        return [
          stu?.usn ?? '—',
          stu?.full_name ?? '—',
          `${sub?.subject_code ?? ''} ${sub?.subject_name ?? ''}`.trim(),
          sec?.name ?? '—',
          r.classes_conducted != null ? Number(r.classes_conducted) : 'N/A',
          r.classes_attended != null ? Number(r.classes_attended) : 'N/A',
          r.attendance_percentage != null ? `${r.attendance_percentage}%` : 'Not Available',
        ]
      })
      return {
        title: 'Subject-wise Attendance Report',
        columns: ['USN', 'Student Name', 'Subject', 'Section', 'Conducted', 'Attended', 'Attendance %'],
        rows,
      }
    }

    if (reportType === 'subject_marks' || reportType === 'backlogs') {
      const filtered = subRows
        .filter(matchesFilters)
        .filter((r) => (reportType === 'backlogs' ? Boolean(r.is_backlog) : true))
      const rows = filtered.map((r) => {
        const stu = r.students as { usn?: string; full_name?: string } | null
        const sub = r.subjects as { subject_code?: string } | null
        const sem = r.semesters as { semester_number?: number } | null
        return [
          stu?.usn ?? '—',
          stu?.full_name ?? '—',
          sub?.subject_code ?? '—',
          `Sem ${sem?.semester_number ?? '—'}`,
          r.internal_marks != null ? Number(r.internal_marks) : 'N/A',
          r.assignment_marks != null ? Number(r.assignment_marks) : 'N/A',
          r.external_marks != null ? Number(r.external_marks) : 'N/A',
          r.total_marks != null ? Number(r.total_marks) : 'N/A',
          String(r.result_status ?? 'pending'),
        ]
      })
      return {
        title: reportType === 'backlogs' ? 'Backlog Report' : 'Subject-wise Marks Report',
        columns: ['USN', 'Student Name', 'Subject', 'Sem', 'Internal', 'Assign', 'External', 'Total', 'Result'],
        rows,
      }
    }

    if (reportType === 'risk_predictions') {
      const rows = riskRows.filter(matchesFilters).map((r) => {
        const stu = r.students as { usn?: string; full_name?: string } | null
        const sem = r.semesters as { label?: string } | null
        return [
          stu?.usn ?? '—',
          stu?.full_name ?? '—',
          sem?.label ?? '—',
          String(r.performance_category ?? '—'),
          String(r.risk_level ?? '—'),
          Number(r.risk_score ?? 0),
          Array.isArray(r.reasons) ? r.reasons.join('; ') : '',
        ]
      })
      return {
        title: 'Academic Risk Prediction Report',
        columns: ['USN', 'Student Name', 'Semester', 'Category', 'Risk Level', 'Score', 'Reasons'],
        rows,
      }
    }

    if (reportType === 'interventions') {
      const rows = intRows.filter(matchesFilters).map((r) => {
        const stu = r.students as { usn?: string; full_name?: string } | null
        const fac = r.faculty as { full_name?: string } | null
        return [
          stu?.usn ?? '—',
          stu?.full_name ?? '—',
          String(r.intervention_type ?? '—'),
          fac?.full_name ?? '—',
          String(r.follow_up_date ?? 'Not set'),
          String(r.status ?? '—'),
          String(r.action_taken ?? ''),
        ]
      })
      return {
        title: 'Faculty Intervention Report',
        columns: ['USN', 'Student Name', 'Type', 'Faculty', 'Follow-up', 'Status', 'Action Taken'],
        rows,
      }
    }

    // faculty_assignments
    const rows = assignRows.map((r) => {
      const fac = r.faculty as { faculty_code?: string; full_name?: string } | null
      const sub = r.subjects as { subject_code?: string; subject_name?: string } | null
      const sem = r.semesters as { label?: string } | null
      const sec = r.sections as { name?: string } | null
      const yr = r.academic_years as { year_label?: string } | null
      return [
        fac?.faculty_code ?? '—',
        fac?.full_name ?? '—',
        `${sub?.subject_code ?? ''} ${sub?.subject_name ?? ''}`.trim(),
        sem?.label ?? '—',
        sec?.name ?? '—',
        yr?.year_label ?? '—',
        String(r.status ?? '—'),
      ]
    })
    return {
      title: 'Faculty Assignment Summary Report',
      columns: ['Faculty ID', 'Faculty Name', 'Subject', 'Semester', 'Section', 'Academic Year', 'Status'],
      rows,
    }
  }, [
    reportType,
    acadRows,
    subRows,
    riskRows,
    intRows,
    assignRows,
    filterYear,
    filterSem,
    filterSection,
    searchQuery,
  ])

  const logReportExport = async (format: 'pdf' | 'csv' | 'xlsx') => {
    if (!supabase || !user) return
    await supabase.from('report_generation_logs').insert({
      generated_by: user.id,
      actor_role: user.role,
      report_type: reportType,
      export_format: format,
      filters: { filterYear, filterSem, filterSection, searchQuery },
      record_count: previewTable.rows.length,
    })
    await recordAuditLog({
      actorProfileId: user.id,
      actorRole: user.role,
      action: 'REPORT_EXPORTED',
      entityType: 'report_generation_logs',
      updatedValues: {
        report_type: reportType,
        format,
        record_count: previewTable.rows.length,
      },
    })
  }

  const handleExportPdf = async () => {
    const yearLabel =
      filterYear === 'all'
        ? 'All Years'
        : (years.find((y) => y.id === filterYear)?.year_label ?? 'Filtered')
    const semLabel = filterSem === 'all' ? 'All Semesters' : `Semester ${filterSem}`
    const secLabel =
      filterSection === 'all'
        ? 'All Sections'
        : `Section ${sections.find((s) => s.id === filterSection)?.name ?? ''}`

    generatePdfReport({
      title: previewTable.title,
      academicYear: yearLabel,
      semester: semLabel,
      section: secLabel,
      columns: previewTable.columns,
      rows: previewTable.rows,
      filename: `smartedu_${reportType}_${new Date().toISOString().slice(0, 10)}.pdf`,
    })
    await logReportExport('pdf')
  }

  const handleExportSheet = async (format: 'csv' | 'xlsx') => {
    const objects = previewTable.rows.map((r) => {
      const obj: Record<string, unknown> = {}
      previewTable.columns.forEach((col, idx) => {
        obj[col] = r[idx]
      })
      return obj
    })
    const ws = XLSX.utils.json_to_sheet(
      objects.length > 0 ? objects : [{ Notice: 'No approved records available.' }],
    )
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Report')
    XLSX.writeFile(
      wb,
      `smartedu_${reportType}_${new Date().toISOString().slice(0, 10)}.${format}`,
    )
    await logReportExport(format)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Reports & Exports</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Generate role-permitted PDF, CSV, and Excel reports from approved academic records.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => handleExportSheet('csv')}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExportSheet('xlsx')}>
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </Button>
          <Button size="sm" onClick={handleExportPdf}>
            <FileText className="h-4 w-4" />
            Download PDF
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </Alert>
      )}

      {/* Report Selector & Filters */}
      <Card>
        <CardContent className="pt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportType)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm lg:col-span-2"
            aria-label="Report Type"
          >
            {availableReportTypes.map((rt) => (
              <option key={rt.value} value={rt.value}>
                {rt.label}
              </option>
            ))}
          </select>

          <select
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
          >
            <option value="all">All Academic Years</option>
            {years.map((y) => (
              <option key={y.id} value={y.id}>
                {y.year_label}
              </option>
            ))}
          </select>

          <select
            value={filterSem}
            onChange={(e) => setFilterSem(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
          >
            <option value="all">All Semesters</option>
            {COLLEGE_CONFIG.semesters.map((s) => (
              <option key={s} value={String(s)}>
                Semester {s}
              </option>
            ))}
          </select>

          <select
            value={filterSection}
            onChange={(e) => setFilterSection(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
          >
            <option value="all">All Sections</option>
            {sections.length > 0
              ? sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    Section {s.name}
                  </option>
                ))
              : COLLEGE_CONFIG.sections.map((name) => (
                  <option key={name} value={name}>
                    Section {name}
                  </option>
                ))}
          </select>

          <div className="relative sm:col-span-2 lg:col-span-5">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
            <Input
              placeholder="Filter report by USN or student name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 max-w-md"
            />
          </div>
        </CardContent>
      </Card>

      {/* Report Preview */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">{previewTable.title} — Preview</CardTitle>
            <CardDescription>
              {COLLEGE_CONFIG.collegeShortName} · {COLLEGE_CONFIG.department} · Showing{' '}
              {previewTable.rows.length} row(s)
            </CardDescription>
          </div>
          <Badge variant="outline" className="uppercase">
            {role} Scope
          </Badge>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading report data...
            </div>
          ) : previewTable.rows.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No approved records available for the selected report and filters.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[500px]">
              <table className="w-full text-sm text-left">
                <thead className="sticky top-0 bg-card">
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    {previewTable.columns.map((col) => (
                      <th key={col} className="py-2.5 px-3">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {previewTable.rows.slice(0, 100).map((row, idx) => (
                    <tr key={idx} className="hover:bg-secondary/40">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="py-2 px-3 text-xs">
                          {String(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
