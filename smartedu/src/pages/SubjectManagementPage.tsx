import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Edit2,
  Loader2,
  Plus,
  Power,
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
  DepartmentRow,
  SemesterRow,
  SubjectCreditRow,
  SubjectRow,
} from '@/types/academic'

function extractCredit(sub: SubjectRow): SubjectCreditRow | null {
  if (!sub.subject_credits) return null
  return Array.isArray(sub.subject_credits)
    ? (sub.subject_credits[0] ?? null)
    : sub.subject_credits
}

export function SubjectManagementPage() {
  const { user } = useAuth()
  const [subjects, setSubjects] = useState<SubjectRow[]>([])
  const [department, setDepartment] = useState<DepartmentRow | null>(null)
  const [semesters, setSemesters] = useState<SemesterRow[]>([])
  const [years, setYears] = useState<AcademicYearRow[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [filterSem, setFilterSem] = useState('all')

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<SubjectRow | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [subjectCode, setSubjectCode] = useState('')
  const [subjectName, setSubjectName] = useState('')
  const [semesterId, setSemesterId] = useState('')
  const [academicYearId, setAcademicYearId] = useState('')
  const [scheme, setScheme] = useState<string>(COLLEGE_CONFIG.scheme)
  const [credits, setCredits] = useState('4')
  const [maxInternal, setMaxInternal] = useState('50')
  const [maxAssignment, setMaxAssignment] = useState('0')
  const [maxExternal, setMaxExternal] = useState('50')
  const [maxTotal, setMaxTotal] = useState('100')
  const [passingMarks, setPassingMarks] = useState('40')
  const [minAttendance, setMinAttendance] = useState('75')

  const loadData = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)

    const [deptRes, semRes, yrRes, subRes] = await Promise.all([
      supabase.from('departments').select('*').eq('code', 'CSE').maybeSingle(),
      supabase.from('semesters').select('*').order('semester_number'),
      supabase.from('academic_years').select('*').order('year_label', { ascending: false }),
      supabase
        .from('subjects')
        .select('*, semesters(semester_number, label), academic_years(year_label), subject_credits(*)')
        .order('subject_code'),
    ])

    if (subRes.error) setError(subRes.error.message)

    setDepartment((deptRes.data as DepartmentRow | null) ?? null)
    setSemesters((semRes.data as SemesterRow[] | null) ?? [])
    setYears((yrRes.data as AcademicYearRow[] | null) ?? [])
    setSubjects((subRes.data as SubjectRow[] | null) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const filteredSubjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return subjects.filter((s) => {
      if (
        q &&
        !s.subject_code.toLowerCase().includes(q) &&
        !s.subject_name.toLowerCase().includes(q)
      ) {
        return false
      }
      if (filterSem !== 'all' && s.semester_id !== filterSem) {
        return false
      }
      return true
    })
  }, [subjects, searchQuery, filterSem])

  const openAddModal = () => {
    setEditing(null)
    setFormError(null)
    setSubjectCode('')
    setSubjectName('')
    setSemesterId(semesters[0]?.id ?? '')
    setAcademicYearId(years.find((y) => y.is_current)?.id ?? years[0]?.id ?? '')
    setScheme(department?.scheme ?? COLLEGE_CONFIG.scheme)
    setCredits('4')
    setMaxInternal('50')
    setMaxAssignment('0')
    setMaxExternal('50')
    setMaxTotal('100')
    setPassingMarks('40')
    setMinAttendance('75')
    setModalOpen(true)
  }

  const openEditModal = (sub: SubjectRow) => {
    const cred = extractCredit(sub)
    setEditing(sub)
    setFormError(null)
    setSubjectCode(sub.subject_code)
    setSubjectName(sub.subject_name)
    setSemesterId(sub.semester_id)
    setAcademicYearId(sub.academic_year_id ?? '')
    setScheme(sub.scheme)
    setCredits(String(cred?.credits ?? 4))
    setMaxInternal(String(cred?.max_internal_marks ?? 50))
    setMaxAssignment(String(cred?.max_assignment_marks ?? 0))
    setMaxExternal(String(cred?.max_external_marks ?? 50))
    setMaxTotal(String(cred?.max_total_marks ?? 100))
    setPassingMarks(String(cred?.passing_marks ?? 40))
    setMinAttendance(String(cred?.min_attendance_pct ?? 75))
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setSuccess(null)

    if (!supabase || !department || !user) return

    const code = subjectCode.trim().toUpperCase()
    const name = subjectName.trim()
    if (!code || !name || !semesterId) {
      setFormError('Subject code, subject name, and semester are required.')
      return
    }

    const numCredits = Number(credits)
    const numInt = Number(maxInternal)
    const numAssign = Number(maxAssignment)
    const numExt = Number(maxExternal)
    const numTotal = Number(maxTotal)
    const numPass = Number(passingMarks)
    const numAtt = Number(minAttendance)

    if (numTotal <= 0 || numInt < 0 || numAssign < 0 || numExt < 0 || numCredits < 0) {
      setFormError('Credits and marks limits must be valid non-negative numbers.')
      return
    }
    if (numAtt < 0 || numAtt > 100) {
      setFormError('Minimum attendance must be between 0 and 100.')
      return
    }

    setSaving(true)

    let targetSubjectId = editing?.id ?? ''

    if (editing) {
      const { error: updErr } = await supabase
        .from('subjects')
        .update({
          subject_code: code,
          subject_name: name,
          semester_id: semesterId,
          academic_year_id: academicYearId || null,
          scheme: scheme.trim() || COLLEGE_CONFIG.scheme,
        })
        .eq('id', editing.id)

      if (updErr) {
        setSaving(false)
        setFormError(updErr.message)
        return
      }
    } else {
      const { data: inserted, error: insErr } = await supabase
        .from('subjects')
        .insert({
          department_id: department.id,
          semester_id: semesterId,
          academic_year_id: academicYearId || null,
          subject_code: code,
          subject_name: name,
          scheme: scheme.trim() || COLLEGE_CONFIG.scheme,
          is_active: true,
        })
        .select('id')
        .single()

      if (insErr || !inserted) {
        setSaving(false)
        setFormError(
          insErr?.code === '23505'
            ? `Subject ${code} already exists for this scheme.`
            : insErr?.message || 'Failed to create subject.',
        )
        return
      }
      targetSubjectId = inserted.id
    }

    const { error: credErr } = await supabase.from('subject_credits').upsert(
      {
        subject_id: targetSubjectId,
        credits: numCredits,
        max_internal_marks: numInt,
        max_assignment_marks: numAssign,
        max_external_marks: numExt,
        max_total_marks: numTotal,
        passing_marks: numPass,
        min_attendance_pct: numAtt,
      },
      { onConflict: 'subject_id' },
    )

    setSaving(false)
    if (credErr) {
      setFormError(credErr.message)
      return
    }

    await recordAuditLog({
      actorProfileId: user.id,
      actorRole: user.role,
      action: editing ? 'SUBJECT_UPDATED' : 'SUBJECT_CREATED',
      entityType: 'subjects',
      entityId: targetSubjectId,
      updatedValues: { subject_code: code, subject_name: name, credits: numCredits },
    })

    setSuccess(`Subject ${code} — ${name} saved.`)
    setModalOpen(false)
    await loadData()
  }

  const handleToggleActive = async (sub: SubjectRow) => {
    if (!supabase) return
    const { error: updErr } = await supabase
      .from('subjects')
      .update({ is_active: !sub.is_active })
      .eq('id', sub.id)

    if (updErr) {
      setError(updErr.message)
      return
    }
    setSuccess(`Subject ${sub.subject_code} ${sub.is_active ? 'deactivated' : 'activated'}.`)
    await loadData()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Subject Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure subjects, credits, and internal/assignment/external maximum marks.
          </p>
        </div>
        <Button size="sm" onClick={openAddModal}>
          <Plus className="h-4 w-4" />
          Add Subject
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

      <Card>
        <CardContent className="pt-6 grid gap-3 sm:grid-cols-2">
          <div className="relative">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
            <Input
              placeholder="Search by subject code or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
          <select
            value={filterSem}
            onChange={(e) => setFilterSem(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
          >
            <option value="all">All Semesters</option>
            {semesters.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Configured Subjects ({filteredSubjects.length})</CardTitle>
          <CardDescription>
            All credits and maximum marks are institution-configurable.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading subjects...
            </div>
          ) : filteredSubjects.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No subjects configured yet. Click &ldquo;Add Subject&rdquo; to create your department
              subjects.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="py-3 px-3">Code</th>
                    <th className="py-3 px-3">Subject Name</th>
                    <th className="py-3 px-3">Semester</th>
                    <th className="py-3 px-3">Credits</th>
                    <th className="py-3 px-3">Max Marks (I/A/E/T)</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredSubjects.map((sub) => {
                    const cred = extractCredit(sub)
                    return (
                      <tr key={sub.id} className="hover:bg-secondary/40">
                        <td className="py-3 px-3 font-mono font-medium">{sub.subject_code}</td>
                        <td className="py-3 px-3">
                          <div className="font-medium">{sub.subject_name}</div>
                          <div className="text-xs text-muted-foreground">
                            {sub.scheme}
                            {sub.academic_years?.year_label
                              ? ` · ${sub.academic_years.year_label}`
                              : ''}
                          </div>
                        </td>
                        <td className="py-3 px-3">{sub.semesters?.label ?? '—'}</td>
                        <td className="py-3 px-3">{cred?.credits ?? '—'}</td>
                        <td className="py-3 px-3 text-xs text-muted-foreground">
                          {cred
                            ? `${cred.max_internal_marks} / ${cred.max_assignment_marks} / ${cred.max_external_marks} / ${cred.max_total_marks}`
                            : 'Not set'}
                        </td>
                        <td className="py-3 px-3">
                          <Badge variant={sub.is_active ? 'success' : 'secondary'}>
                            {sub.is_active ? 'Active' : 'Inactive'}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 text-right space-x-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Edit Subject"
                            onClick={() => openEditModal(sub)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title={sub.is_active ? 'Deactivate' : 'Activate'}
                            onClick={() => handleToggleActive(sub)}
                          >
                            <Power className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-lg">
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="text-base">
                  {editing ? `Edit Subject — ${editing.subject_code}` : 'Add Subject'}
                </CardTitle>
                <CardDescription>
                  Configure subject details, credits, and assessment limits.
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setModalOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                {formError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </Alert>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="sub-code">Subject Code *</Label>
                    <Input
                      id="sub-code"
                      placeholder="e.g., BCS304"
                      value={subjectCode}
                      onChange={(e) => setSubjectCode(e.target.value.toUpperCase())}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sub-name">Subject Name *</Label>
                    <Input
                      id="sub-name"
                      placeholder="e.g., Data Structures"
                      value={subjectName}
                      onChange={(e) => setSubjectName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sub-sem">Semester *</Label>
                    <select
                      id="sub-sem"
                      value={semesterId}
                      onChange={(e) => setSemesterId(e.target.value)}
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                    >
                      {semesters.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sub-ay">Academic Year</Label>
                    <select
                      id="sub-ay"
                      value={academicYearId}
                      onChange={(e) => setAcademicYearId(e.target.value)}
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                    >
                      <option value="">All / Unspecified</option>
                      {years.map((y) => (
                        <option key={y.id} value={y.id}>
                          {y.year_label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sub-scheme">Scheme</Label>
                    <Input
                      id="sub-scheme"
                      value={scheme}
                      onChange={(e) => setScheme(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sub-credits">Credits</Label>
                    <Input
                      id="sub-credits"
                      type="number"
                      step="0.5"
                      value={credits}
                      onChange={(e) => setCredits(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sub-int">Max Internal Marks</Label>
                    <Input
                      id="sub-int"
                      type="number"
                      value={maxInternal}
                      onChange={(e) => setMaxInternal(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sub-assign">Max Assignment Marks</Label>
                    <Input
                      id="sub-assign"
                      type="number"
                      value={maxAssignment}
                      onChange={(e) => setMaxAssignment(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sub-ext">Max External Marks</Label>
                    <Input
                      id="sub-ext"
                      type="number"
                      value={maxExternal}
                      onChange={(e) => setMaxExternal(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sub-tot">Max Total Marks</Label>
                    <Input
                      id="sub-tot"
                      type="number"
                      value={maxTotal}
                      onChange={(e) => setMaxTotal(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sub-pass">Passing Marks</Label>
                    <Input
                      id="sub-pass"
                      type="number"
                      value={passingMarks}
                      onChange={(e) => setPassingMarks(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sub-att">Min Attendance (%)</Label>
                    <Input
                      id="sub-att"
                      type="number"
                      value={minAttendance}
                      onChange={(e) => setMinAttendance(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving...' : 'Save Subject'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
