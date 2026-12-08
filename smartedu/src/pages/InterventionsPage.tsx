import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  HeartHandshake,
  Loader2,
  Plus,
  Search,
  X,
} from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { COLLEGE_CONFIG } from '@/config/college'
import { useAuth } from '@/context/AuthContext'
import { recordAuditLog } from '@/lib/audit'
import { supabase } from '@/lib/supabase'
import type {
  AcademicYearRow,
  FacultyRow,
  SectionRow,
  SemesterRow,
  StudentRow,
} from '@/types/academic'

const INTERVENTION_TYPES = [
  'Academic Counselling',
  'Remedial Classes',
  'Attendance Improvement',
  'Subject-specific Support',
  'Backlog Assistance',
  'Assignment Support',
  'Performance Monitoring',
  'Other',
] as const

const INTERVENTION_STATUSES = ['Pending', 'In Progress', 'Completed', 'Cancelled'] as const
const PAGE_SIZE = 12

interface InterventionRow {
  id: string
  student_id: string
  faculty_id: string
  academic_year_id: string | null
  semester_id: string | null
  section_id: string | null
  intervention_type: string
  reason: string
  identified_problem: string | null
  recommended_action: string | null
  action_taken: string
  intervention_date: string
  follow_up_date: string | null
  status: string
  remarks: string | null
  outcome: string | null
  created_at: string
  updated_at: string
  students?: { usn: string; full_name: string; current_semester: number } | null
  faculty?: { id: string; faculty_code: string; full_name: string; official_email: string; profile_id: string | null } | null
  semesters?: { semester_number: number; label: string } | null
  sections?: { name: string } | null
  academic_years?: { year_label: string } | null
}

interface HistoryRow {
  id: string
  previous_status: string | null
  new_status: string
  notes: string | null
  created_at: string
  profiles?: { full_name: string } | null
}

export function InterventionsPage() {
  const { user } = useAuth()
  const isHod = user?.role === 'hod'

  const [interventions, setInterventions] = useState<InterventionRow[]>([])
  const [students, setStudents] = useState<StudentRow[]>([])
  const [facultyList, setFacultyList] = useState<FacultyRow[]>([])
  const [years, setYears] = useState<AcademicYearRow[]>([])
  const [semesters, setSemesters] = useState<SemesterRow[]>([])
  const [sections, setSections] = useState<SectionRow[]>([])
  const [predictions, setPredictions] = useState<Record<string, unknown>[]>([])
  const [acadRecords, setAcadRecords] = useState<Record<string, unknown>[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [filterYear, setFilterYear] = useState('all')
  const [filterSem, setFilterSem] = useState('all')
  const [filterSection, setFilterSection] = useState('all')
  const [filterFaculty, setFilterFaculty] = useState('all')
  const [filterType, setFilterType] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [filterRisk, setFilterRisk] = useState('all')
  const [page, setPage] = useState(1)

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [cStudentId, setCStudentId] = useState('')
  const [cFacultyId, setCFacultyId] = useState('')
  const [cYearId, setCYearId] = useState('')
  const [cSemId, setCSemId] = useState('')
  const [cSectionId, setCSectionId] = useState('')
  const [cType, setCType] = useState<string>(INTERVENTION_TYPES[0])
  const [cReason, setCReason] = useState('')
  const [cProblem, setCProblem] = useState('')
  const [cRecommended, setCRecommended] = useState('')
  const [cAction, setCAction] = useState('')
  const [cDate, setCDate] = useState(new Date().toISOString().slice(0, 10))
  const [cFollowUp, setCFollowUp] = useState('')

  // Detail / Update Modal
  const [detailItem, setDetailItem] = useState<InterventionRow | null>(null)
  const [history, setHistory] = useState<HistoryRow[]>([])
  const [uStatus, setUStatus] = useState('Pending')
  const [uFacultyId, setUFacultyId] = useState('')
  const [uAction, setUAction] = useState('')
  const [uFollowUp, setUFollowUp] = useState('')
  const [uOutcome, setUOutcome] = useState('')
  const [uRemarks, setURemarks] = useState('')
  const [updating, setUpdating] = useState(false)

  const loadData = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)

    const [intRes, stuRes, facRes, yrRes, semRes, secRes, predRes, acadRes] = await Promise.all([
      supabase
        .from('faculty_interventions')
        .select(
          '*, students(usn, full_name, current_semester), faculty(id, faculty_code, full_name, official_email, profile_id), semesters(semester_number, label), sections(name), academic_years(year_label)',
        )
        .eq('is_demo', false)
        .order('created_at', { ascending: false }),
      supabase
        .from('students')
        .select('*, sections(name)')
        .eq('academic_status', 'active')
        .eq('is_demo', false)
        .order('usn'),
      supabase.from('faculty').select('*').eq('account_status', 'active').order('full_name'),
      supabase.from('academic_years').select('*').order('year_label', { ascending: false }),
      supabase.from('semesters').select('*').order('semester_number'),
      supabase.from('sections').select('*').order('name'),
      supabase.from('performance_predictions').select('student_id, risk_level').eq('is_demo', false),
      supabase
        .from('student_academic_records')
        .select('student_id, avg_attendance, backlog_count')
        .eq('is_approved', true)
        .eq('is_demo', false),
    ])

    if (intRes.error) setError(intRes.error.message)

    const loadedYears = (yrRes.data as AcademicYearRow[] | null) ?? []
    const loadedSems = (semRes.data as SemesterRow[] | null) ?? []
    const loadedSecs = (secRes.data as SectionRow[] | null) ?? []

    setInterventions((intRes.data as InterventionRow[] | null) ?? [])
    setStudents((stuRes.data as StudentRow[] | null) ?? [])
    setFacultyList((facRes.data as FacultyRow[] | null) ?? [])
    setYears(loadedYears)
    setSemesters(loadedSems)
    setSections(loadedSecs)
    setPredictions((predRes.data as Record<string, unknown>[] | null) ?? [])
    setAcadRecords((acadRes.data as Record<string, unknown>[] | null) ?? [])

    setCYearId((prev) => prev || (loadedYears.find((y) => y.is_current)?.id ?? loadedYears[0]?.id ?? ''))
    setCSemId((prev) => prev || loadedSems[0]?.id || '')
    setCSectionId((prev) => prev || loadedSecs[0]?.id || '')
    if (user?.facultyId) setCFacultyId((prev) => prev || user.facultyId || '')
    setLoading(false)
  }, [user?.facultyId])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const riskByStudent = useMemo(() => {
    const map = new Map<string, string>()
    for (const p of predictions) {
      map.set(String(p.student_id), String(p.risk_level))
    }
    return map
  }, [predictions])

  const todayStr = new Date().toISOString().slice(0, 10)

  const kpis = useMemo(() => {
    const pending = interventions.filter((i) => i.status === 'Pending').length
    const inProgress = interventions.filter((i) => i.status === 'In Progress').length
    const completed = interventions.filter((i) => i.status === 'Completed').length
    const overdue = interventions.filter(
      (i) =>
        (i.status === 'Pending' || i.status === 'In Progress') &&
        i.follow_up_date &&
        i.follow_up_date < todayStr,
    ).length

    const highRiskIds = new Set(
      predictions.filter((p) => p.risk_level === 'High Risk').map((p) => String(p.student_id)),
    )
    const intervenedIds = new Set(interventions.map((i) => i.student_id))
    const highRiskWithoutIntervention = Array.from(highRiskIds).filter(
      (id) => !intervenedIds.has(id),
    ).length

    const activeBacklogs = new Set(
      acadRecords.filter((r) => Number(r.backlog_count ?? 0) > 0).map((r) => String(r.student_id)),
    ).size
    const lowAttendance = new Set(
      acadRecords
        .filter((r) => r.avg_attendance != null && Number(r.avg_attendance) < 75)
        .map((r) => String(r.student_id)),
    ).size

    return {
      totalSupportStudents: new Set([
        ...interventions.map((i) => i.student_id),
        ...Array.from(highRiskIds),
      ]).size,
      pending,
      inProgress,
      completed,
      overdue,
      highRiskCount: highRiskIds.size,
      highRiskWithoutIntervention,
      activeBacklogs,
      lowAttendance,
    }
  }, [interventions, predictions, acadRecords, todayStr])

  const filteredInterventions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return interventions.filter((item) => {
      if (q) {
        const usn = item.students?.usn?.toLowerCase() ?? ''
        const sName = item.students?.full_name?.toLowerCase() ?? ''
        const fName = item.faculty?.full_name?.toLowerCase() ?? ''
        if (!usn.includes(q) && !sName.includes(q) && !fName.includes(q)) return false
      }
      if (filterYear !== 'all' && item.academic_year_id !== filterYear) return false
      if (filterSem !== 'all' && String(item.semesters?.semester_number ?? '') !== filterSem) {
        return false
      }
      if (filterSection !== 'all' && item.section_id !== filterSection) return false
      if (filterFaculty !== 'all' && item.faculty_id !== filterFaculty) return false
      if (filterType !== 'all' && item.intervention_type !== filterType) return false
      if (filterStatus !== 'all' && item.status !== filterStatus) return false
      if (filterRisk !== 'all' && riskByStudent.get(item.student_id) !== filterRisk) return false
      return true
    })
  }, [
    interventions,
    searchQuery,
    filterYear,
    filterSem,
    filterSection,
    filterFaculty,
    filterType,
    filterStatus,
    filterRisk,
    riskByStudent,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredInterventions.length / PAGE_SIZE))
  const paginated = filteredInterventions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !user) return
    setError(null)
    setSuccess(null)

    const targetFacultyId = cFacultyId || user.facultyId || ''
    if (!cStudentId || !targetFacultyId || !cReason.trim() || !cAction.trim()) {
      setError('Student, assigned faculty, reason, and action taken are required.')
      return
    }

    setSaving(true)

    const { data: created, error: insErr } = await supabase
      .from('faculty_interventions')
      .insert({
        student_id: cStudentId,
        faculty_id: targetFacultyId,
        academic_year_id: cYearId || null,
        semester_id: cSemId || null,
        section_id: cSectionId || null,
        intervention_type: cType,
        reason: cReason.trim(),
        identified_problem: cProblem.trim() || null,
        recommended_action: cRecommended.trim() || null,
        action_taken: cAction.trim(),
        intervention_date: cDate,
        follow_up_date: cFollowUp || null,
        status: 'Pending',
        created_by: user.id,
        is_demo: false,
      })
      .select('id')
      .single()

    if (insErr || !created) {
      setSaving(false)
      setError(insErr?.message || 'Failed to create intervention.')
      return
    }

    await supabase.from('intervention_history').insert({
      intervention_id: created.id,
      changed_by: user.id,
      previous_status: null,
      new_status: 'Pending',
      new_faculty_id: targetFacultyId,
      notes: 'Intervention created.',
    })

    const assignedFac = facultyList.find((f) => f.id === targetFacultyId)
    if (assignedFac?.profile_id) {
      await supabase.from('notifications').insert({
        recipient_profile_id: assignedFac.profile_id,
        recipient_email: assignedFac.official_email,
        subject: 'New Student Intervention Assigned',
        body: `An intervention (${cType}) has been assigned to you.`,
        channel: 'in_app',
        status: 'Sent',
        created_by: user.id,
      })
    }

    await recordAuditLog({
      actorProfileId: user.id,
      actorRole: user.role,
      action: 'INTERVENTION_CREATED',
      entityType: 'faculty_interventions',
      entityId: created.id,
      updatedValues: { intervention_type: cType, student_id: cStudentId },
    })

    setSaving(false)
    setCreateOpen(false)
    setCReason('')
    setCProblem('')
    setCRecommended('')
    setCAction('')
    setSuccess('Intervention created and assigned successfully.')
    await loadData()
  }

  const openDetails = async (item: InterventionRow) => {
    setDetailItem(item)
    setUStatus(item.status)
    setUFacultyId(item.faculty_id)
    setUAction(item.action_taken)
    setUFollowUp(item.follow_up_date ?? '')
    setUOutcome(item.outcome ?? '')
    setURemarks(item.remarks ?? '')

    if (supabase) {
      const { data } = await supabase
        .from('intervention_history')
        .select('*, profiles(full_name)')
        .eq('intervention_id', item.id)
        .order('created_at', { ascending: false })
      setHistory((data as HistoryRow[] | null) ?? [])
    }
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !detailItem || !user) return
    setUpdating(true)
    setError(null)

    const { error: updErr } = await supabase
      .from('faculty_interventions')
      .update({
        status: uStatus,
        faculty_id: isHod ? uFacultyId : detailItem.faculty_id,
        action_taken: uAction.trim(),
        follow_up_date: uFollowUp || null,
        outcome: uOutcome.trim() || null,
        remarks: uRemarks.trim() || null,
      })
      .eq('id', detailItem.id)

    if (updErr) {
      setUpdating(false)
      setError(updErr.message)
      return
    }

    await supabase.from('intervention_history').insert({
      intervention_id: detailItem.id,
      changed_by: user.id,
      previous_status: detailItem.status,
      new_status: uStatus,
      previous_faculty_id: detailItem.faculty_id,
      new_faculty_id: isHod ? uFacultyId : detailItem.faculty_id,
      notes: uRemarks.trim() || `Status updated to ${uStatus}.`,
    })

    if (isHod && uFacultyId !== detailItem.faculty_id) {
      const newFac = facultyList.find((f) => f.id === uFacultyId)
      if (newFac?.profile_id) {
        await supabase.from('notifications').insert({
          recipient_profile_id: newFac.profile_id,
          recipient_email: newFac.official_email,
          subject: 'Student Intervention Reassigned to You',
          body: `HOD reassigned an intervention for ${detailItem.students?.usn ?? 'a student'} to you.`,
          channel: 'in_app',
          status: 'Sent',
          created_by: user.id,
        })
      }
    }

    setUpdating(false)
    setDetailItem(null)
    setSuccess('Intervention updated successfully.')
    await loadData()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Student Support & Faculty Interventions
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Track academic counselling, remedial classes, follow-ups, and support outcomes.
          </p>
        </div>

        <Button size="sm" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Create Intervention
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </Alert>
      )}
      {success && (
        <Alert variant="success">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{success}</span>
        </Alert>
      )}

      {/* Support Dashboard KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardDescription>Pending / In Progress</CardDescription>
            <HeartHandshake className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {kpis.pending} / {kpis.inProgress}
            </p>
            <p className="text-xs text-muted-foreground">{kpis.completed} completed</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardDescription>Overdue Follow-ups</CardDescription>
            <Clock className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{kpis.overdue}</p>
            <p className="text-xs text-muted-foreground">Past scheduled follow-up date</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardDescription>High-Risk Students</CardDescription>
            <AlertTriangle className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{kpis.highRiskCount}</p>
            <p className="text-xs text-muted-foreground">
              {kpis.highRiskWithoutIntervention} without intervention
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Backlogs / Low Attendance</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              {kpis.activeBacklogs} / {kpis.lowAttendance}
            </p>
            <p className="text-xs text-muted-foreground">Approved records &lt; 75% att</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
            <Input
              placeholder="Search USN, student, or faculty..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              className="pl-9"
            />
          </div>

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
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                Section {s.name}
              </option>
            ))}
          </select>

          {isHod && (
            <select
              value={filterFaculty}
              onChange={(e) => setFilterFaculty(e.target.value)}
              className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
            >
              <option value="all">All Faculty</option>
              {facultyList.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.full_name}
                </option>
              ))}
            </select>
          )}

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
          >
            <option value="all">All Types</option>
            {INTERVENTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
          >
            <option value="all">All Statuses</option>
            {INTERVENTION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={filterRisk}
            onChange={(e) => setFilterRisk(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
          >
            <option value="all">All Risk Levels</option>
            <option value="High Risk">High Risk</option>
            <option value="Medium Risk">Medium Risk</option>
            <option value="Low Risk">Low Risk</option>
          </select>
        </CardContent>
      </Card>

      {/* Interventions Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Intervention Records ({filteredInterventions.length})
          </CardTitle>
          <CardDescription>
            Click Details to update progress, reassign (HOD), or view status history.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading interventions...
            </div>
          ) : paginated.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No intervention records found matching your filters.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                      <th className="py-2.5 px-3">Student</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Assigned Faculty</th>
                      <th className="py-2.5 px-3">Follow-up</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {paginated.map((item) => {
                      const isOverdue =
                        (item.status === 'Pending' || item.status === 'In Progress') &&
                        item.follow_up_date &&
                        item.follow_up_date < todayStr

                      return (
                        <tr key={item.id} className="hover:bg-secondary/40">
                          <td className="py-2.5 px-3">
                            <Link
                              to={`/students/${item.students?.usn ?? ''}`}
                              className="font-medium hover:underline"
                            >
                              {item.students?.full_name ?? '—'}
                            </Link>
                            <div className="text-xs font-mono text-muted-foreground">
                              {item.students?.usn}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-xs">{item.intervention_type}</td>
                          <td className="py-2.5 px-3 text-xs">
                            {item.faculty?.full_name ?? '—'}
                          </td>
                          <td className="py-2.5 px-3 text-xs">
                            {item.follow_up_date ?? 'Not set'}
                            {isOverdue && (
                              <Badge variant="destructive" className="ml-1.5 text-[10px]">
                                Overdue
                              </Badge>
                            )}
                          </td>
                          <td className="py-2.5 px-3">
                            <Badge
                              variant={
                                item.status === 'Completed'
                                  ? 'success'
                                  : item.status === 'In Progress'
                                    ? 'warning'
                                    : item.status === 'Cancelled'
                                      ? 'secondary'
                                      : 'outline'
                              }
                            >
                              {item.status}
                            </Badge>
                          </td>
                          <td className="py-2.5 px-3 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => openDetails(item)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Details
                            </Button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 mt-4 border-t border-border text-xs text-muted-foreground">
                  <span>
                    Page {page} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Create Intervention Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-lg">
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="text-base">Create Faculty Intervention</CardTitle>
                <CardDescription>
                  Record academic support for an authorized student.
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setCreateOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreate} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Student *</Label>
                    <select
                      value={cStudentId}
                      onChange={(e) => setCStudentId(e.target.value)}
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                    >
                      <option value="">Select student</option>
                      {students.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.usn} — {s.full_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Assigned Faculty *</Label>
                    <select
                      value={cFacultyId}
                      onChange={(e) => setCFacultyId(e.target.value)}
                      disabled={!isHod && Boolean(user?.facultyId)}
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                    >
                      <option value="">Select faculty</option>
                      {facultyList.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.full_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Intervention Type *</Label>
                    <select
                      value={cType}
                      onChange={(e) => setCType(e.target.value)}
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                    >
                      {INTERVENTION_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Semester</Label>
                    <select
                      value={cSemId}
                      onChange={(e) => setCSemId(e.target.value)}
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                    >
                      {semesters.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Intervention Date</Label>
                    <Input
                      type="date"
                      value={cDate}
                      onChange={(e) => setCDate(e.target.value)}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Follow-up Date</Label>
                    <Input
                      type="date"
                      value={cFollowUp}
                      onChange={(e) => setCFollowUp(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Reason for Intervention *</Label>
                  <Input
                    placeholder="e.g., Attendance below 70% and 2 active backlogs"
                    value={cReason}
                    onChange={(e) => setCReason(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Identified Academic Problem</Label>
                  <Input
                    placeholder="Specific subject or study challenge"
                    value={cProblem}
                    onChange={(e) => setCProblem(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Recommended Action</Label>
                  <Input
                    placeholder="Recommended support plan"
                    value={cRecommended}
                    onChange={(e) => setCRecommended(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Initial Action Taken *</Label>
                  <Input
                    placeholder="e.g., Conducted 1-on-1 counselling and shared study plan"
                    value={cAction}
                    onChange={(e) => setCAction(e.target.value)}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving...' : 'Create Intervention'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Details & Update Modal */}
      {detailItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-lg">
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="text-base">
                  {detailItem.students?.full_name} ({detailItem.students?.usn})
                </CardTitle>
                <CardDescription>
                  {detailItem.intervention_type} · Created{' '}
                  {new Date(detailItem.created_at).toLocaleDateString()}
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setDetailItem(null)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg bg-secondary/40 p-3 text-xs space-y-1">
                <p>
                  <strong>Reason:</strong> {detailItem.reason}
                </p>
                {detailItem.identified_problem && (
                  <p>
                    <strong>Identified Problem:</strong> {detailItem.identified_problem}
                  </p>
                )}
                {detailItem.recommended_action && (
                  <p>
                    <strong>Recommended Action:</strong> {detailItem.recommended_action}
                  </p>
                )}
              </div>

              <form onSubmit={handleUpdate} className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Status</Label>
                    <select
                      value={uStatus}
                      onChange={(e) => setUStatus(e.target.value)}
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                    >
                      {INTERVENTION_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">Follow-up Date</Label>
                    <Input
                      type="date"
                      value={uFollowUp}
                      onChange={(e) => setUFollowUp(e.target.value)}
                    />
                  </div>
                </div>

                {isHod && (
                  <div className="space-y-1">
                    <Label className="text-xs">Reassign Faculty (HOD Only)</Label>
                    <select
                      value={uFacultyId}
                      onChange={(e) => setUFacultyId(e.target.value)}
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                    >
                      {facultyList.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.full_name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1">
                  <Label className="text-xs">Action Taken</Label>
                  <Input value={uAction} onChange={(e) => setUAction(e.target.value)} />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Outcome</Label>
                  <Input
                    placeholder="Observed outcome"
                    value={uOutcome}
                    onChange={(e) => setUOutcome(e.target.value)}
                  />
                </div>

                <div className="space-y-1">
                  <Label className="text-xs">Remarks</Label>
                  <Input
                    placeholder="Update notes"
                    value={uRemarks}
                    onChange={(e) => setURemarks(e.target.value)}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setDetailItem(null)}>
                    Close
                  </Button>
                  <Button type="submit" disabled={updating}>
                    {updating ? 'Updating...' : 'Save Update'}
                  </Button>
                </div>
              </form>

              {/* Intervention History */}
              <div className="pt-3 border-t border-border space-y-2">
                <p className="text-xs font-semibold">Status & Update History</p>
                {history.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No history entries yet.</p>
                ) : (
                  <div className="space-y-1.5">
                    {history.map((h) => (
                      <div key={h.id} className="text-xs border-l-2 border-primary pl-2.5 py-0.5">
                        <span className="font-medium">{h.new_status}</span>
                        {h.notes ? ` — ${h.notes}` : ''}
                        <div className="text-[11px] text-muted-foreground">
                          {h.profiles?.full_name ?? 'User'} ·{' '}
                          {new Date(h.created_at).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
