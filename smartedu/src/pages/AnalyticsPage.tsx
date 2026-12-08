import { useCallback, useEffect, useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AlertCircle, BarChart3, Download, Info, Loader2, Printer } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { COLLEGE_CONFIG } from '@/config/college'
import { supabase } from '@/lib/supabase'
import type { AcademicYearRow, SectionRow, SubjectRow } from '@/types/academic'

const CATEGORY_COLORS: Record<string, string> = {
  Excellent: '#10b981',
  Good: '#3b82f6',
  Average: '#f59e0b',
  'At Risk': '#ef4444',
  'Insufficient Academic Data': '#94a3b8',
}

const RISK_COLORS: Record<string, string> = {
  'Low Risk': '#10b981',
  'Medium Risk': '#f59e0b',
  'High Risk': '#ef4444',
}

type AnalyticsTab = 'overview' | 'sections' | 'subjects' | 'exports'

export function AnalyticsPage() {
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('overview')
  const [dataMode, setDataMode] = useState<'real' | 'demo'>('real')

  const [years, setYears] = useState<AcademicYearRow[]>([])
  const [sections, setSections] = useState<SectionRow[]>([])
  const [subjects, setSubjects] = useState<SubjectRow[]>([])

  const [totalStudentsCount, setTotalStudentsCount] = useState(0)
  const [totalFacultyCount, setTotalFacultyCount] = useState(0)
  const [totalSubjectsCount, setTotalSubjectsCount] = useState(0)
  const [pendingSubmissionsCount, setPendingSubmissionsCount] = useState(0)

  const [academicRecords, setAcademicRecords] = useState<Record<string, unknown>[]>([])
  const [subjectRecords, setSubjectRecords] = useState<Record<string, unknown>[]>([])
  const [predictions, setPredictions] = useState<Record<string, unknown>[]>([])

  // 6 Dashboard Filters
  const [filterYear, setFilterYear] = useState('all')
  const [filterSem, setFilterSem] = useState('all')
  const [filterSection, setFilterSection] = useState('all')
  const [filterSubject, setFilterSubject] = useState('all')
  const [filterCategory, setFilterCategory] = useState('all')
  const [filterRisk, setFilterRisk] = useState('all')

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadAnalytics = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)

    const [yrRes, secRes, subListRes, stuCnt, facCnt, subCnt, pendCnt, acadRes, subRecRes, predRes] =
      await Promise.all([
        supabase.from('academic_years').select('*').order('year_label', { ascending: false }),
        supabase.from('sections').select('*').order('name'),
        supabase.from('subjects').select('*').eq('is_active', true).order('subject_code'),
        supabase.from('students').select('*', { count: 'exact', head: true }).eq('is_demo', false),
        supabase.from('faculty').select('*', { count: 'exact', head: true }),
        supabase.from('subjects').select('*', { count: 'exact', head: true }),
        supabase
          .from('academic_submissions')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'submitted')
          .eq('is_demo', false),
        supabase
          .from('student_academic_records')
          .select('*, semesters(semester_number, label), sections(name), academic_years(year_label)')
          .eq('is_approved', true)
          .eq('is_demo', dataMode === 'demo'),
        supabase
          .from('student_subject_records')
          .select(
            '*, subjects(subject_code, subject_name), semesters(semester_number, label), sections(name)',
          )
          .eq('is_approved', true)
          .eq('is_demo', dataMode === 'demo'),
        supabase
          .from('performance_predictions')
          .select('*, students(usn, full_name, section_id), semesters(semester_number, label)')
          .eq('is_demo', dataMode === 'demo'),
      ])

    if (acadRes.error) setError(acadRes.error.message)

    setYears((yrRes.data as AcademicYearRow[] | null) ?? [])
    setSections((secRes.data as SectionRow[] | null) ?? [])
    setSubjects((subListRes.data as SubjectRow[] | null) ?? [])

    setTotalStudentsCount(stuCnt.count ?? 0)
    setTotalFacultyCount(facCnt.count ?? 0)
    setTotalSubjectsCount(subCnt.count ?? 0)
    setPendingSubmissionsCount(pendCnt.count ?? 0)

    setAcademicRecords((acadRes.data as Record<string, unknown>[] | null) ?? [])
    setSubjectRecords((subRecRes.data as Record<string, unknown>[] | null) ?? [])
    setPredictions((predRes.data as Record<string, unknown>[] | null) ?? [])
    setLoading(false)
  }, [dataMode])

  useEffect(() => {
    void loadAnalytics()
  }, [loadAnalytics])

  // Prediction lookup by student_id for Category & Risk filters
  const filteredPredictions = useMemo(() => {
    return predictions.filter((p) => {
      const sem = p.semesters as { semester_number?: number } | null
      const stu = p.students as { section_id?: string } | null
      if (filterYear !== 'all' && p.academic_year_id !== filterYear) return false
      if (filterSem !== 'all' && String(sem?.semester_number ?? '') !== filterSem) return false
      if (filterSection !== 'all' && stu?.section_id !== filterSection) return false
      if (filterCategory !== 'all' && p.performance_category !== filterCategory) return false
      if (filterRisk !== 'all' && p.risk_level !== filterRisk) return false
      return true
    })
  }, [predictions, filterYear, filterSem, filterSection, filterCategory, filterRisk])

  const allowedStudentIdsByPred = useMemo(() => {
    if (filterCategory === 'all' && filterRisk === 'all') return null
    return new Set(filteredPredictions.map((p) => String(p.student_id)))
  }, [filteredPredictions, filterCategory, filterRisk])

  const filteredAcad = useMemo(() => {
    return academicRecords.filter((r) => {
      const sem = r.semesters as { semester_number?: number } | null
      if (filterYear !== 'all' && r.academic_year_id !== filterYear) return false
      if (filterSem !== 'all' && String(sem?.semester_number ?? '') !== filterSem) return false
      if (filterSection !== 'all' && r.section_id !== filterSection) return false
      if (allowedStudentIdsByPred && !allowedStudentIdsByPred.has(String(r.student_id))) {
        return false
      }
      return true
    })
  }, [academicRecords, filterYear, filterSem, filterSection, allowedStudentIdsByPred])

  const filteredSub = useMemo(() => {
    return subjectRecords.filter((r) => {
      const sem = r.semesters as { semester_number?: number } | null
      if (filterYear !== 'all' && r.academic_year_id !== filterYear) return false
      if (filterSem !== 'all' && String(sem?.semester_number ?? '') !== filterSem) return false
      if (filterSection !== 'all' && r.section_id !== filterSection) return false
      if (filterSubject !== 'all' && r.subject_id !== filterSubject) return false
      if (allowedStudentIdsByPred && !allowedStudentIdsByPred.has(String(r.student_id))) {
        return false
      }
      return true
    })
  }, [subjectRecords, filterYear, filterSem, filterSection, filterSubject, allowedStudentIdsByPred])

  // 10 KPIs (official approved records only; missing -> null -> "No academic data available.")
  const kpis = useMemo(() => {
    const attVals = filteredAcad
      .map((r) => (r.avg_attendance != null ? Number(r.avg_attendance) : null))
      .filter((v): v is number => v != null)
    const sgpaVals = filteredAcad
      .map((r) => (r.sgpa != null ? Number(r.sgpa) : null))
      .filter((v): v is number => v != null)
    const cgpaVals = filteredAcad
      .map((r) => (r.cgpa != null ? Number(r.cgpa) : null))
      .filter((v): v is number => v != null)

    const evaluatedSubs = filteredSub.filter(
      (r) => r.result_status === 'pass' || r.result_status === 'fail',
    )
    const passedSubs = evaluatedSubs.filter((r) => r.result_status === 'pass')

    const backlogStudents = new Set(
      filteredAcad.filter((r) => Number(r.backlog_count ?? 0) > 0).map((r) => String(r.student_id)),
    )
    const atRiskStudents = new Set(
      filteredPredictions
        .filter((p) => p.risk_level === 'High Risk' || p.risk_level === 'Medium Risk')
        .map((p) => String(p.student_id)),
    )

    return {
      avgAttendance:
        attVals.length > 0
          ? Number((attVals.reduce((a, b) => a + b, 0) / attVals.length).toFixed(2))
          : null,
      avgSgpa:
        sgpaVals.length > 0
          ? Number((sgpaVals.reduce((a, b) => a + b, 0) / sgpaVals.length).toFixed(2))
          : null,
      avgCgpa:
        cgpaVals.length > 0
          ? Number((cgpaVals.reduce((a, b) => a + b, 0) / cgpaVals.length).toFixed(2))
          : null,
      passPercentage:
        evaluatedSubs.length > 0
          ? Number(((passedSubs.length / evaluatedSubs.length) * 100).toFixed(1))
          : null,
      studentsWithBacklogs: filteredAcad.length > 0 ? backlogStudents.size : null,
      studentsAtRisk: filteredPredictions.length > 0 ? atRiskStudents.size : null,
    }
  }, [filteredAcad, filteredSub, filteredPredictions])

  // 8-Semester Graph (SGPA, Attendance, Backlogs)
  const eightSemesterData = useMemo(() => {
    return COLLEGE_CONFIG.semesters.map((semNum) => {
      const matching = filteredAcad.filter((r) => {
        const s = r.semesters as { semester_number?: number } | null
        return s?.semester_number === semNum
      })
      const sgpaVals = matching
        .map((r) => (r.sgpa != null ? Number(r.sgpa) : null))
        .filter((v): v is number => v != null)
      const attVals = matching
        .map((r) => (r.avg_attendance != null ? Number(r.avg_attendance) : null))
        .filter((v): v is number => v != null)
      const backlogSum = matching.reduce((sum, r) => sum + Number(r.backlog_count ?? 0), 0)

      return {
        semester: `Sem ${semNum}`,
        avgSgpa:
          sgpaVals.length > 0
            ? Number((sgpaVals.reduce((a, b) => a + b, 0) / sgpaVals.length).toFixed(2))
            : null,
        avgAttendance:
          attVals.length > 0
            ? Number((attVals.reduce((a, b) => a + b, 0) / attVals.length).toFixed(1))
            : null,
        backlogs: matching.length > 0 ? backlogSum : 0,
      }
    })
  }, [filteredAcad])

  // Section comparison (A, B, C)
  const sectionComparisonData = useMemo(() => {
    return sections.map((sec) => {
      const matchingAcad = filteredAcad.filter((r) => r.section_id === sec.id)
      const matchingSub = filteredSub.filter((r) => r.section_id === sec.id)
      const uniqueStudents = new Set(matchingAcad.map((r) => String(r.student_id)))

      const sgpaVals = matchingAcad
        .map((r) => (r.sgpa != null ? Number(r.sgpa) : null))
        .filter((v): v is number => v != null)
      const cgpaVals = matchingAcad
        .map((r) => (r.cgpa != null ? Number(r.cgpa) : null))
        .filter((v): v is number => v != null)
      const attVals = matchingAcad
        .map((r) => (r.avg_attendance != null ? Number(r.avg_attendance) : null))
        .filter((v): v is number => v != null)
      const evalSubs = matchingSub.filter(
        (r) => r.result_status === 'pass' || r.result_status === 'fail',
      )
      const passSubs = evalSubs.filter((r) => r.result_status === 'pass')
      const backlogs = matchingAcad.reduce((sum, r) => sum + Number(r.backlog_count ?? 0), 0)
      const riskCount = filteredPredictions.filter((p) => {
        const stu = p.students as { section_id?: string } | null
        return stu?.section_id === sec.id && p.risk_level !== 'Low Risk'
      }).length

      return {
        section: `Section ${sec.name}`,
        studentCount: uniqueStudents.size,
        avgSgpa:
          sgpaVals.length > 0
            ? Number((sgpaVals.reduce((a, b) => a + b, 0) / sgpaVals.length).toFixed(2))
            : null,
        avgCgpa:
          cgpaVals.length > 0
            ? Number((cgpaVals.reduce((a, b) => a + b, 0) / cgpaVals.length).toFixed(2))
            : null,
        avgAttendance:
          attVals.length > 0
            ? Number((attVals.reduce((a, b) => a + b, 0) / attVals.length).toFixed(1))
            : null,
        passPercentage:
          evalSubs.length > 0
            ? Number(((passSubs.length / evalSubs.length) * 100).toFixed(1))
            : null,
        backlogCount: backlogs,
        studentsAtRisk: riskCount,
        sufficientData: matchingAcad.length > 0,
      }
    })
  }, [sections, filteredAcad, filteredSub, filteredPredictions])

  // Subject-wise detailed analytics
  const subjectStatsData = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string
        code: string
        name: string
        semester: string
        section: string
        studentIds: Set<string>
        intSum: number
        intCnt: number
        assignSum: number
        assignCnt: number
        extSum: number
        extCnt: number
        totSum: number
        totCnt: number
        evalCnt: number
        passCnt: number
        failCnt: number
        backlogCnt: number
      }
    >()

    for (const r of filteredSub) {
      const subj = r.subjects as { subject_code?: string; subject_name?: string } | null
      const sem = r.semesters as { label?: string } | null
      const sec = r.sections as { name?: string } | null
      const key = `${String(r.subject_id)}_${String(r.section_id)}_${String(r.semester_id)}`
      const cur = map.get(key) ?? {
        key,
        code: subj?.subject_code ?? '—',
        name: subj?.subject_name ?? 'Subject',
        semester: sem?.label ?? '—',
        section: sec?.name ?? '—',
        studentIds: new Set<string>(),
        intSum: 0,
        intCnt: 0,
        assignSum: 0,
        assignCnt: 0,
        extSum: 0,
        extCnt: 0,
        totSum: 0,
        totCnt: 0,
        evalCnt: 0,
        passCnt: 0,
        failCnt: 0,
        backlogCnt: 0,
      }

      cur.studentIds.add(String(r.student_id))
      if (r.internal_marks != null) {
        cur.intSum += Number(r.internal_marks)
        cur.intCnt += 1
      }
      if (r.assignment_marks != null) {
        cur.assignSum += Number(r.assignment_marks)
        cur.assignCnt += 1
      }
      if (r.external_marks != null) {
        cur.extSum += Number(r.external_marks)
        cur.extCnt += 1
      }
      if (r.total_marks != null) {
        cur.totSum += Number(r.total_marks)
        cur.totCnt += 1
      }
      if (r.result_status === 'pass' || r.result_status === 'fail') {
        cur.evalCnt += 1
        if (r.result_status === 'pass') cur.passCnt += 1
        else cur.failCnt += 1
      }
      if (r.is_backlog) cur.backlogCnt += 1
      map.set(key, cur)
    }

    return Array.from(map.values()).map((s) => ({
      ...s,
      studentCount: s.studentIds.size,
      avgInternal: s.intCnt > 0 ? Number((s.intSum / s.intCnt).toFixed(1)) : null,
      avgAssignment: s.assignCnt > 0 ? Number((s.assignSum / s.assignCnt).toFixed(1)) : null,
      avgExternal: s.extCnt > 0 ? Number((s.extSum / s.extCnt).toFixed(1)) : null,
      avgTotal: s.totCnt > 0 ? Number((s.totSum / s.totCnt).toFixed(1)) : null,
      passPercentage:
        s.evalCnt > 0 ? Number(((s.passCnt / s.evalCnt) * 100).toFixed(1)) : null,
    }))
  }, [filteredSub])

  // Category & Risk Pie Charts
  const categoryPieData = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const p of filteredPredictions) {
      const cat = String(p.performance_category ?? 'Insufficient Academic Data')
      counts[cat] = (counts[cat] ?? 0) + 1
    }
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [filteredPredictions])

  const riskPieData = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const p of filteredPredictions) {
      const rl = String(p.risk_level ?? '')
      if (rl) counts[rl] = (counts[rl] ?? 0) + 1
    }
    return Object.entries(counts).map(([name, value]) => ({ name, value }))
  }, [filteredPredictions])

  const exportCsvReport = (reportType: string, dataRows: Record<string, unknown>[]) => {
    const yearLabel =
      filterYear === 'all'
        ? 'All Years'
        : (years.find((y) => y.id === filterYear)?.year_label ?? 'Filtered')
    const semLabel = filterSem === 'all' ? 'All Semesters' : `Semester ${filterSem}`
    const secLabel =
      filterSection === 'all'
        ? 'All Sections'
        : `Section ${sections.find((s) => s.id === filterSection)?.name ?? ''}`
    const generatedAt = new Date().toISOString().slice(0, 10)

    const annotated = dataRows.map((row) => ({
      ...row,
      'Academic Year': yearLabel,
      Semester: semLabel,
      Section: secLabel,
      'Generated Date': generatedAt,
    }))

    const ws = XLSX.utils.json_to_sheet(
      annotated.length > 0
        ? annotated
        : [{ Note: 'No approved academic data available for selected filters.' }],
    )
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Report')
    XLSX.writeFile(wb, `smartedu_${reportType}_${generatedAt}.csv`)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Academic Analytics Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Official analytics computed strictly from approved academic records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
            <button
              type="button"
              onClick={() => setDataMode('real')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                dataMode === 'real'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Real Data
            </button>
            <button
              type="button"
              onClick={() => setDataMode('demo')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                dataMode === 'demo'
                  ? 'bg-amber-500 text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Demo Data
            </button>
          </div>
          <Badge variant={dataMode === 'demo' ? 'warning' : 'outline'}>
            {dataMode === 'demo' ? 'DEMO DATA — SYNTHETIC' : 'Approved Real Records'}
          </Badge>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" />
            Print / PDF
          </Button>
        </div>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </Alert>
      )}

      {/* 6 Filters */}
      <Card>
        <CardContent className="pt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <select
            value={filterYear}
            onChange={(e) => setFilterYear(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
            aria-label="Filter by academic year"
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
            aria-label="Filter by semester"
          >
            <option value="all">All Semesters (1–8)</option>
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
            aria-label="Filter by section"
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

          <select
            value={filterSubject}
            onChange={(e) => setFilterSubject(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
            aria-label="Filter by subject"
          >
            <option value="all">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.subject_code}
              </option>
            ))}
          </select>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            <option value="Excellent">Excellent</option>
            <option value="Good">Good</option>
            <option value="Average">Average</option>
            <option value="At Risk">At Risk</option>
          </select>

          <select
            value={filterRisk}
            onChange={(e) => setFilterRisk(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
            aria-label="Filter by risk level"
          >
            <option value="all">All Risk Levels</option>
            <option value="Low Risk">Low Risk</option>
            <option value="Medium Risk">Medium Risk</option>
            <option value="High Risk">High Risk</option>
          </select>
        </CardContent>
      </Card>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['overview', 'Overview & Charts'],
            ['sections', 'Section-wise Analytics'],
            ['subjects', 'Subject-wise Analytics'],
            ['exports', 'Analytics Reports & Exports'],
          ] as [AnalyticsTab, string][]
        ).map(([key, label]) => (
          <Button
            key={key}
            size="sm"
            variant={activeTab === key ? 'default' : 'outline'}
            onClick={() => setActiveTab(key)}
          >
            {label}
          </Button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading official analytics from Supabase...
        </div>
      ) : (
        <>
          {/* 10 KPI Cards */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Students</CardDescription>
                <CardTitle className="text-lg">{totalStudentsCount}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Faculty</CardDescription>
                <CardTitle className="text-lg">{totalFacultyCount}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Total Subjects</CardDescription>
                <CardTitle className="text-lg">{totalSubjectsCount}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Average Attendance</CardDescription>
                <CardTitle className="text-lg">
                  {kpis.avgAttendance != null
                    ? `${kpis.avgAttendance}%`
                    : 'No academic data available.'}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Average SGPA</CardDescription>
                <CardTitle className="text-lg">
                  {kpis.avgSgpa != null ? kpis.avgSgpa : 'No academic data available.'}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Average CGPA</CardDescription>
                <CardTitle className="text-lg">
                  {kpis.avgCgpa != null ? kpis.avgCgpa : 'No academic data available.'}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Pass Percentage</CardDescription>
                <CardTitle className="text-lg">
                  {kpis.passPercentage != null
                    ? `${kpis.passPercentage}%`
                    : 'No academic data available.'}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Students w/ Backlogs</CardDescription>
                <CardTitle className="text-lg">
                  {kpis.studentsWithBacklogs != null
                    ? kpis.studentsWithBacklogs
                    : 'No academic data available.'}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Students at Risk</CardDescription>
                <CardTitle className="text-lg">
                  {kpis.studentsAtRisk != null
                    ? kpis.studentsAtRisk
                    : 'No academic data available.'}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardDescription>Pending Submissions</CardDescription>
                <CardTitle className="text-lg">{pendingSubmissionsCount}</CardTitle>
              </CardHeader>
            </Card>
          </div>

          {activeTab === 'overview' && (
            <div className="grid gap-6 lg:grid-cols-2">
              {/* 1. 8-Semester SGPA Trend */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-primary" />
                    8-Semester SGPA Trend (Sem 1–8)
                  </CardTitle>
                  <CardDescription>
                    Missing semesters remain unplotted rather than zero.
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-72">
                  {filteredAcad.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                      No academic data available.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={eightSemesterData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="semester" fontSize={12} />
                        <YAxis domain={[0, 10]} fontSize={12} />
                        <Tooltip />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="avgSgpa"
                          name="Avg SGPA"
                          stroke="#1e3a8a"
                          strokeWidth={2}
                          connectNulls={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* 2. Attendance Trend */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Semester Attendance Trend</CardTitle>
                  <CardDescription>Average approved attendance (%) per semester.</CardDescription>
                </CardHeader>
                <CardContent className="h-72">
                  {filteredAcad.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                      No academic data available.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={eightSemesterData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="semester" fontSize={12} />
                        <YAxis domain={[0, 100]} fontSize={12} />
                        <Tooltip />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="avgAttendance"
                          name="Avg Attendance %"
                          stroke="#0ea5e9"
                          strokeWidth={2}
                          connectNulls={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* 3. Section Comparison Bar Chart */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Section Comparison (A, B, C)</CardTitle>
                  <CardDescription>Average Attendance % by section.</CardDescription>
                </CardHeader>
                <CardContent className="h-72">
                  {filteredAcad.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                      No academic data available.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={sectionComparisonData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="section" fontSize={12} />
                        <YAxis domain={[0, 100]} fontSize={12} />
                        <Tooltip />
                        <Legend />
                        <Bar
                          dataKey="avgAttendance"
                          name="Avg Attendance %"
                          fill="#2563eb"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* 4. Backlog Distribution by Semester */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Backlog Distribution by Semester</CardTitle>
                  <CardDescription>Total approved backlogs recorded per semester.</CardDescription>
                </CardHeader>
                <CardContent className="h-72">
                  {filteredAcad.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                      No academic data available.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={eightSemesterData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="semester" fontSize={12} />
                        <YAxis allowDecimals={false} fontSize={12} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="backlogs" name="Backlogs" fill="#ef4444" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* 5. Performance Categories Pie */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Performance Category Distribution</CardTitle>
                  <CardDescription>
                    Institutional analytics categories (not official VTU classifications).
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-72">
                  {categoryPieData.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-sm text-muted-foreground gap-2">
                      <Info className="h-5 w-5 text-primary" />
                      <span>No academic data available.</span>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryPieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={80}
                          label
                        >
                          {categoryPieData.map((entry) => (
                            <Cell
                              key={entry.name}
                              fill={CATEGORY_COLORS[entry.name] ?? '#64748b'}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* 6. Risk Level Pie */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Academic Risk Distribution</CardTitle>
                  <CardDescription>
                    Rule-based early warning distribution across evaluated students.
                  </CardDescription>
                </CardHeader>
                <CardContent className="h-72">
                  {riskPieData.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-sm text-muted-foreground gap-2">
                      <Info className="h-5 w-5 text-primary" />
                      <span>No academic data available.</span>
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={riskPieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={45}
                          outerRadius={80}
                          label
                        >
                          {riskPieData.map((entry) => (
                            <Cell
                              key={entry.name}
                              fill={RISK_COLORS[entry.name] ?? '#64748b'}
                            />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'sections' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Section-wise Comparison (A, B, C)</CardTitle>
                <CardDescription>
                  Sections without approved academic records are marked as Insufficient Data.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead>
                      <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                        <th className="py-2.5 px-3">Section</th>
                        <th className="py-2.5 px-3">Students</th>
                        <th className="py-2.5 px-3">Avg SGPA</th>
                        <th className="py-2.5 px-3">Avg CGPA</th>
                        <th className="py-2.5 px-3">Avg Att</th>
                        <th className="py-2.5 px-3">Pass %</th>
                        <th className="py-2.5 px-3">Backlogs</th>
                        <th className="py-2.5 px-3">At Risk</th>
                        <th className="py-2.5 px-3">Data Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {sectionComparisonData.map((s) => (
                        <tr key={s.section}>
                          <td className="py-2.5 px-3 font-medium">{s.section}</td>
                          <td className="py-2.5 px-3">{s.studentCount}</td>
                          <td className="py-2.5 px-3">{s.avgSgpa ?? 'Not Available'}</td>
                          <td className="py-2.5 px-3">{s.avgCgpa ?? 'Not Available'}</td>
                          <td className="py-2.5 px-3">
                            {s.avgAttendance != null ? `${s.avgAttendance}%` : 'Not Available'}
                          </td>
                          <td className="py-2.5 px-3">
                            {s.passPercentage != null ? `${s.passPercentage}%` : 'Not Available'}
                          </td>
                          <td className="py-2.5 px-3">{s.backlogCount}</td>
                          <td className="py-2.5 px-3">{s.studentsAtRisk}</td>
                          <td className="py-2.5 px-3">
                            <Badge variant={s.sufficientData ? 'success' : 'secondary'}>
                              {s.sufficientData ? 'Sufficient' : 'Insufficient Data'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === 'subjects' && (
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Subject-wise Average Marks & Pass %</CardTitle>
                </CardHeader>
                <CardContent className="h-72">
                  {subjectStatsData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                      No academic data available.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={subjectStatsData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="code" fontSize={11} />
                        <YAxis domain={[0, 100]} fontSize={12} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="avgTotal" name="Avg Total Marks" fill="#6366f1" />
                        <Bar dataKey="passPercentage" name="Pass %" fill="#10b981" />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Subject Performance Breakdown</CardTitle>
                </CardHeader>
                <CardContent>
                  {subjectStatsData.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4">
                      No academic data available.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead>
                          <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                            <th className="py-2.5 px-2">Subject</th>
                            <th className="py-2.5 px-2">Sem / Sec</th>
                            <th className="py-2.5 px-2">Students</th>
                            <th className="py-2.5 px-2">Avg Int</th>
                            <th className="py-2.5 px-2">Avg Assign</th>
                            <th className="py-2.5 px-2">Avg Ext</th>
                            <th className="py-2.5 px-2">Avg Total</th>
                            <th className="py-2.5 px-2">Pass %</th>
                            <th className="py-2.5 px-2">Failures</th>
                            <th className="py-2.5 px-2">Backlogs</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {subjectStatsData.map((s) => (
                            <tr key={s.key}>
                              <td className="py-2.5 px-2 text-xs">
                                <span className="font-mono font-semibold mr-1">{s.code}</span>
                                {s.name}
                              </td>
                              <td className="py-2.5 px-2 text-xs">
                                {s.semester} · Sec {s.section}
                              </td>
                              <td className="py-2.5 px-2">{s.studentCount}</td>
                              <td className="py-2.5 px-2">{s.avgInternal ?? '—'}</td>
                              <td className="py-2.5 px-2">{s.avgAssignment ?? '—'}</td>
                              <td className="py-2.5 px-2">{s.avgExternal ?? '—'}</td>
                              <td className="py-2.5 px-2 font-medium">{s.avgTotal ?? '—'}</td>
                              <td className="py-2.5 px-2">
                                {s.passPercentage != null ? `${s.passPercentage}%` : 'Pending'}
                              </td>
                              <td className="py-2.5 px-2">{s.failCnt}</td>
                              <td className="py-2.5 px-2">{s.backlogCnt}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'exports' && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Analytics Reports & CSV Exports</CardTitle>
                <CardDescription>
                  All exports respect your current role permissions and include academic year,
                  semester, section, and generation date.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Button
                  variant="outline"
                  className="justify-start"
                  onClick={() =>
                    exportCsvReport(
                      'section_performance',
                      sectionComparisonData as Record<string, unknown>[],
                    )
                  }
                >
                  <Download className="h-4 w-4" />
                  Section Performance Report (CSV)
                </Button>
                <Button
                  variant="outline"
                  className="justify-start"
                  onClick={() =>
                    exportCsvReport(
                      'subject_performance',
                      subjectStatsData.map((s) => ({
                        Code: s.code,
                        Subject: s.name,
                        Students: s.studentCount,
                        AvgInternal: s.avgInternal ?? 'N/A',
                        AvgExternal: s.avgExternal ?? 'N/A',
                        AvgTotal: s.avgTotal ?? 'N/A',
                        PassPercentage: s.passPercentage ?? 'Pending',
                        Backlogs: s.backlogCnt,
                      })),
                    )
                  }
                >
                  <Download className="h-4 w-4" />
                  Subject Performance Report (CSV)
                </Button>
                <Button
                  variant="outline"
                  className="justify-start"
                  onClick={() =>
                    exportCsvReport(
                      'academic_risk',
                      filteredPredictions.map((p) => {
                        const stu = p.students as { usn?: string; full_name?: string } | null
                        return {
                          USN: stu?.usn ?? '',
                          Name: stu?.full_name ?? '',
                          Category: p.performance_category,
                          RiskLevel: p.risk_level,
                          RiskScore: p.risk_score,
                          Reasons: Array.isArray(p.reasons) ? p.reasons.join('; ') : '',
                        }
                      }),
                    )
                  }
                >
                  <Download className="h-4 w-4" />
                  Academic Risk Report (CSV)
                </Button>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
