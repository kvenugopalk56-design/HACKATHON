import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  Plus,
  Trash2,
} from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'
import { recordAuditLog } from '@/lib/audit'
import { supabase } from '@/lib/supabase'
import type {
  AcademicYearRow,
  FacultyAssignmentRow,
  FacultyRow,
  SectionRow,
  SemesterRow,
  SubjectRow,
} from '@/types/academic'

export function FacultyAssignmentsPage() {
  const { user } = useAuth()
  const [assignments, setAssignments] = useState<FacultyAssignmentRow[]>([])
  const [facultyList, setFacultyList] = useState<FacultyRow[]>([])
  const [years, setYears] = useState<AcademicYearRow[]>([])
  const [semesters, setSemesters] = useState<SemesterRow[]>([])
  const [sections, setSections] = useState<SectionRow[]>([])
  const [subjects, setSubjects] = useState<SubjectRow[]>([])

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Form fields
  const [facultyId, setFacultyId] = useState('')
  const [academicYearId, setAcademicYearId] = useState('')
  const [semesterId, setSemesterId] = useState('')
  const [sectionId, setSectionId] = useState('')
  const [subjectId, setSubjectId] = useState('')

  const loadData = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)

    const [assignRes, facRes, yrRes, semRes, secRes, subRes] = await Promise.all([
      supabase
        .from('faculty_assignments')
        .select(
          '*, faculty(faculty_code, full_name, official_email, profile_id), subjects(subject_code, subject_name), semesters(semester_number, label), sections(name), academic_years(year_label)',
        )
        .order('created_at', { ascending: false }),
      supabase.from('faculty').select('*').eq('account_status', 'active').order('full_name'),
      supabase.from('academic_years').select('*').eq('is_active', true).order('year_label', { ascending: false }),
      supabase.from('semesters').select('*').eq('is_active', true).order('semester_number'),
      supabase.from('sections').select('*').eq('is_active', true).order('name'),
      supabase.from('subjects').select('*, semesters(semester_number, label)').eq('is_active', true).order('subject_code'),
    ])

    if (assignRes.error) setError(assignRes.error.message)

    const loadedYears = (yrRes.data as AcademicYearRow[] | null) ?? []
    const loadedSems = (semRes.data as SemesterRow[] | null) ?? []
    const loadedSecs = (secRes.data as SectionRow[] | null) ?? []

    setAssignments((assignRes.data as FacultyAssignmentRow[] | null) ?? [])
    setFacultyList((facRes.data as FacultyRow[] | null) ?? [])
    setYears(loadedYears)
    setSemesters(loadedSems)
    setSections(loadedSecs)
    setSubjects((subRes.data as SubjectRow[] | null) ?? [])

    setAcademicYearId((prev) => prev || (loadedYears.find((y) => y.is_current)?.id ?? loadedYears[0]?.id ?? ''))
    setSemesterId((prev) => prev || loadedSems[0]?.id || '')
    setSectionId((prev) => prev || loadedSecs[0]?.id || '')
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const subjectsForSemester = useMemo(() => {
    if (!semesterId) return subjects
    return subjects.filter((s) => s.semester_id === semesterId)
  }, [subjects, semesterId])

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (!supabase || !user) return
    if (!facultyId || !academicYearId || !semesterId || !sectionId || !subjectId) {
      setError('Please select faculty, academic year, semester, section, and subject.')
      return
    }

    // Prevent duplicate active assignment for same subject + semester + section + academic year
    const duplicate = assignments.find(
      (a) =>
        a.status === 'active' &&
        a.subject_id === subjectId &&
        a.semester_id === semesterId &&
        a.section_id === sectionId &&
        a.academic_year_id === academicYearId,
    )
    if (duplicate) {
      setError(
        `Duplicate assignment rejected: ${duplicate.subjects?.subject_code ?? 'Subject'} in Section ${duplicate.sections?.name ?? ''} is already assigned to ${duplicate.faculty?.full_name ?? 'another faculty member'}.`,
      )
      return
    }

    setSaving(true)

    const { data: created, error: insErr } = await supabase
      .from('faculty_assignments')
      .insert({
        faculty_id: facultyId,
        subject_id: subjectId,
        semester_id: semesterId,
        section_id: sectionId,
        academic_year_id: academicYearId,
        assigned_by: user.id,
        status: 'active',
      })
      .select('id')
      .single()

    if (insErr || !created) {
      setSaving(false)
      setError(
        insErr?.code === '23505'
          ? 'Duplicate assignment rejected by database constraint.'
          : insErr?.message || 'Failed to save assignment.',
      )
      return
    }

    await recordAuditLog({
      actorProfileId: user.id,
      actorRole: user.role,
      action: 'FACULTY_ASSIGNMENT_CREATED',
      entityType: 'faculty_assignments',
      entityId: created.id,
      updatedValues: { facultyId, subjectId, semesterId, sectionId, academicYearId },
    })

    // Trigger server-side Resend Edge Function (assignmentId only — never trust frontend email)
    const selectedFaculty = facultyList.find((f) => f.id === facultyId)
    const selectedSubject = subjects.find((s) => s.id === subjectId)
    const selectedSem = semesters.find((s) => s.id === semesterId)
    const selectedSec = sections.find((s) => s.id === sectionId)

    let emailNote = ''
    const { data: fnData, error: fnErr } = await supabase.functions.invoke(
      'send-assignment-email',
      { body: { assignmentId: created.id } },
    )

    if (!fnErr && fnData?.sent) {
      emailNote = `Email accepted by Resend for ${selectedFaculty?.official_email ?? 'faculty'}.`
    } else {
      const reason =
        fnData?.error ||
        fnErr?.message ||
        'Edge Function send-assignment-email is not deployed yet.'
      emailNote = `Email not sent (${reason}). You can retry from Email History.`

      // Ensure faculty still receives an in-app notification if Edge Function was unreachable
      if (selectedFaculty?.profile_id) {
        await supabase.from('notifications').insert({
          recipient_profile_id: selectedFaculty.profile_id,
          recipient_email: selectedFaculty.official_email,
          assignment_id: created.id,
          title: 'New Teaching Assignment',
          subject: 'New Teaching Assignment',
          body: `${selectedSubject?.subject_code ?? ''} ${selectedSubject?.subject_name ?? ''} · ${selectedSem?.label ?? ''} · Section ${selectedSec?.name ?? ''}`,
          channel: 'in_app',
          notification_type: 'assignment',
          related_record_id: created.id,
          related_route: '/my-assignments',
          status: 'Sent',
          created_by: user.id,
        })
      }
    }

    setSaving(false)
    setSuccess(`Assignment saved successfully. ${emailNote}`)
    setSubjectId('')
    await loadData()
  }

  const handleDeactivate = async (assignment: FacultyAssignmentRow) => {
    if (!supabase || !user) return
    const { error: updErr } = await supabase
      .from('faculty_assignments')
      .update({ status: 'inactive' })
      .eq('id', assignment.id)

    if (updErr) {
      setError(updErr.message)
      return
    }
    setSuccess('Assignment marked as inactive.')
    await loadData()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Faculty Assignments</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Assign faculty independently to subjects across Semesters 1–8 and Sections A, B, C.
        </p>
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

      {/* Assignment Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Create New Assignment</CardTitle>
          <CardDescription>
            Same subject can be assigned to different faculty for Sections A, B, and C.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAssign} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="space-y-1.5">
              <Label htmlFor="assign-fac">Faculty *</Label>
              <select
                id="assign-fac"
                value={facultyId}
                onChange={(e) => setFacultyId(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
              >
                <option value="">Select faculty</option>
                {facultyList.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.full_name} ({f.faculty_code})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="assign-ay">Academic Year *</Label>
              <select
                id="assign-ay"
                value={academicYearId}
                onChange={(e) => setAcademicYearId(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
              >
                <option value="">Select year</option>
                {years.map((y) => (
                  <option key={y.id} value={y.id}>
                    {y.year_label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="assign-sem">Semester *</Label>
              <select
                id="assign-sem"
                value={semesterId}
                onChange={(e) => {
                  setSemesterId(e.target.value)
                  setSubjectId('')
                }}
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
              >
                <option value="">Select semester</option>
                {semesters.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="assign-sec">Section *</Label>
              <select
                id="assign-sec"
                value={sectionId}
                onChange={(e) => setSectionId(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
              >
                <option value="">Select section</option>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    Section {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="assign-sub">Subject *</Label>
              <select
                id="assign-sub"
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
              >
                <option value="">Select subject</option>
                {subjectsForSemester.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.subject_code} — {sub.subject_name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2 lg:col-span-5 flex items-center justify-between pt-2">
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                Assignment notifications are logged and dispatched via Resend Edge Function.
              </span>
              <Button type="submit" disabled={saving}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                {saving ? 'Assigning...' : 'Assign Faculty'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Assignments Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Existing Assignments ({assignments.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading assignments...
            </div>
          ) : assignments.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No faculty assignments created yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="py-3 px-3">Faculty</th>
                    <th className="py-3 px-3">Subject</th>
                    <th className="py-3 px-3">Semester</th>
                    <th className="py-3 px-3">Section</th>
                    <th className="py-3 px-3">Academic Year</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {assignments.map((a) => (
                    <tr key={a.id} className="hover:bg-secondary/40">
                      <td className="py-3 px-3">
                        <div className="font-medium">{a.faculty?.full_name ?? '—'}</div>
                        <div className="text-xs text-muted-foreground">
                          {a.faculty?.official_email}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className="font-mono text-xs mr-1.5">
                          {a.subjects?.subject_code}
                        </span>
                        {a.subjects?.subject_name}
                      </td>
                      <td className="py-3 px-3">{a.semesters?.label ?? '—'}</td>
                      <td className="py-3 px-3">Section {a.sections?.name ?? '—'}</td>
                      <td className="py-3 px-3">{a.academic_years?.year_label ?? '—'}</td>
                      <td className="py-3 px-3">
                        <Badge
                          variant={a.status === 'active' ? 'success' : 'secondary'}
                          className="capitalize"
                        >
                          {a.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {a.status === 'active' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Deactivate Assignment"
                            onClick={() => handleDeactivate(a)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        )}
                      </td>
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
