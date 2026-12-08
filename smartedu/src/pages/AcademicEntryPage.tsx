import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Lock,
  Save,
  Send,
  Upload,
  X,
} from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/context/AuthContext'
import {
  calculateAttendancePercentage,
  evaluateSubjectResult,
  type GradingConfiguration,
} from '@/lib/academicCalc'
import { recordAuditLog } from '@/lib/audit'
import { supabase } from '@/lib/supabase'
import type { FacultyAssignmentRow, SubjectCreditRow } from '@/types/academic'

type EntryTab = 'all' | 'attendance' | 'internal' | 'assignment' | 'external'

interface StudentEntryRow {
  studentId: string
  usn: string
  fullName: string
  recordId: string | null
  classesConducted: string
  classesAttended: string
  internalMarks: string
  assignmentMarks: string
  externalMarks: string
  isApproved: boolean
}

interface SubmissionInfo {
  id: string
  status: 'draft' | 'submitted' | 'approved' | 'rejected'
  remarks: string | null
}

interface ImportPreview {
  validRows: {
    usn: string
    classesConducted: string
    classesAttended: string
    internalMarks: string
    assignmentMarks: string
    externalMarks: string
  }[]
  errors: string[]
}

export function AcademicEntryPage() {
  const { user } = useAuth()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [assignments, setAssignments] = useState<FacultyAssignmentRow[]>([])
  const [selectedAssignmentId, setSelectedAssignmentId] = useState('')
  const [activeTab, setActiveTab] = useState<EntryTab>('all')

  const [subjectLimits, setSubjectLimits] = useState<SubjectCreditRow | null>(null)
  const [gradingConfig, setGradingConfig] = useState<GradingConfiguration | null>(null)
  const [submission, setSubmission] = useState<SubmissionInfo | null>(null)
  const [rows, setRows] = useState<StudentEntryRow[]>([])

  const [loading, setLoading] = useState(true)
  const [loadingClass, setLoadingClass] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null)

  const selectedAssignment = useMemo(
    () => assignments.find((a) => a.id === selectedAssignmentId) ?? null,
    [assignments, selectedAssignmentId],
  )

  const loadAssignments = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error: fetchErr } = await supabase
      .from('faculty_assignments')
      .select(
        '*, faculty(faculty_code, full_name, official_email, profile_id), subjects(subject_code, subject_name), semesters(semester_number, label), sections(name), academic_years(year_label)',
      )
      .eq('status', 'active')
      .order('created_at', { ascending: false })

    if (fetchErr) setError(fetchErr.message)
    const list = (data as FacultyAssignmentRow[] | null) ?? []
    setAssignments(list)
    if (list.length > 0 && !selectedAssignmentId) {
      setSelectedAssignmentId(list[0].id)
    }
    setLoading(false)
  }, [selectedAssignmentId])

  useEffect(() => {
    void loadAssignments()
  }, [loadAssignments])

  const loadClassRecords = useCallback(async () => {
    if (!supabase || !selectedAssignment) {
      setRows([])
      return
    }

    setLoadingClass(true)
    setError(null)
    setSuccess(null)

    const semNum = selectedAssignment.semesters?.semester_number

    const [credRes, gradeRes, subRes, stuRes, recRes] = await Promise.all([
      supabase
        .from('subject_credits')
        .select('*')
        .eq('subject_id', selectedAssignment.subject_id)
        .maybeSingle(),
      supabase.from('grading_configurations').select('*').maybeSingle(),
      supabase
        .from('academic_submissions')
        .select('id, status, remarks')
        .eq('assignment_id', selectedAssignment.id)
        .eq('is_demo', false)
        .maybeSingle(),
      supabase
        .from('students')
        .select('id, usn, full_name')
        .eq('section_id', selectedAssignment.section_id)
        .eq('current_semester', semNum ?? 1)
        .eq('academic_status', 'active')
        .eq('is_demo', false)
        .order('usn'),
      supabase
        .from('student_subject_records')
        .select('*')
        .eq('subject_id', selectedAssignment.subject_id)
        .eq('section_id', selectedAssignment.section_id)
        .eq('semester_id', selectedAssignment.semester_id)
        .eq('academic_year_id', selectedAssignment.academic_year_id)
        .eq('is_demo', false),
    ])

    setSubjectLimits((credRes.data as SubjectCreditRow | null) ?? null)
    setGradingConfig((gradeRes.data as GradingConfiguration | null) ?? null)
    setSubmission((subRes.data as SubmissionInfo | null) ?? null)

    const existingMap = new Map(
      ((recRes.data as Record<string, unknown>[] | null) ?? []).map((r) => [
        String(r.student_id),
        r,
      ]),
    )

    const merged: StudentEntryRow[] = (
      (stuRes.data as { id: string; usn: string; full_name: string }[] | null) ?? []
    ).map((stu) => {
      const rec = existingMap.get(stu.id)
      return {
        studentId: stu.id,
        usn: stu.usn,
        fullName: stu.full_name,
        recordId: rec ? String(rec.id) : null,
        classesConducted:
          rec?.classes_conducted != null ? String(rec.classes_conducted) : '',
        classesAttended:
          rec?.classes_attended != null ? String(rec.classes_attended) : '',
        internalMarks: rec?.internal_marks != null ? String(rec.internal_marks) : '',
        assignmentMarks:
          rec?.assignment_marks != null ? String(rec.assignment_marks) : '',
        externalMarks: rec?.external_marks != null ? String(rec.external_marks) : '',
        isApproved: Boolean(rec?.is_approved),
      }
    })

    setRows(merged)
    setLoadingClass(false)
  }, [selectedAssignment])

  useEffect(() => {
    void loadClassRecords()
  }, [loadClassRecords])

  const isLocked = submission?.status === 'approved' || submission?.status === 'submitted'

  const updateRow = (studentId: string, field: keyof StudentEntryRow, value: string) => {
    setRows((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, [field]: value } : r)),
    )
  }

  const validateAllRows = (): string | null => {
    const maxInt = subjectLimits?.max_internal_marks ?? 50
    const maxAssign = subjectLimits?.max_assignment_marks ?? 50
    const maxExt = subjectLimits?.max_external_marks ?? 100

    for (const row of rows) {
      const cond = row.classesConducted === '' ? null : Number(row.classesConducted)
      const att = row.classesAttended === '' ? null : Number(row.classesAttended)
      const intM = row.internalMarks === '' ? null : Number(row.internalMarks)
      const assignM = row.assignmentMarks === '' ? null : Number(row.assignmentMarks)
      const extM = row.externalMarks === '' ? null : Number(row.externalMarks)

      if (cond != null && (Number.isNaN(cond) || cond < 0)) {
        return `${row.usn}: Classes conducted must be 0 or greater.`
      }
      if (att != null && (Number.isNaN(att) || att < 0)) {
        return `${row.usn}: Classes attended must be 0 or greater.`
      }
      if (att != null && cond != null && att > cond) {
        return `${row.usn}: Attended classes (${att}) cannot exceed conducted classes (${cond}).`
      }
      if (intM != null && (Number.isNaN(intM) || intM < 0 || intM > maxInt)) {
        return `${row.usn}: Internal marks must be between 0 and ${maxInt}.`
      }
      if (assignM != null && (Number.isNaN(assignM) || assignM < 0 || assignM > maxAssign)) {
        return `${row.usn}: Assignment marks must be between 0 and ${maxAssign}.`
      }
      if (extM != null && (Number.isNaN(extM) || extM < 0 || extM > maxExt)) {
        return `${row.usn}: External marks must be between 0 and ${maxExt}.`
      }
    }
    return null
  }

  const handleSave = async (targetStatus: 'draft' | 'submitted') => {
    if (!supabase || !selectedAssignment || !user) return
    setError(null)
    setSuccess(null)

    if (isLocked) {
      setError('This submission is currently locked for review or already approved.')
      return
    }

    const validationErr = validateAllRows()
    if (validationErr) {
      setError(validationErr)
      return
    }

    setSaving(true)

    try {
      // 1. Upsert academic_submissions
      const { data: subData, error: subErr } = await supabase
        .from('academic_submissions')
        .upsert(
          {
            assignment_id: selectedAssignment.id,
            faculty_id: selectedAssignment.faculty_id,
            academic_year_id: selectedAssignment.academic_year_id,
            semester_id: selectedAssignment.semester_id,
            section_id: selectedAssignment.section_id,
            subject_id: selectedAssignment.subject_id,
            status: targetStatus,
            submitted_at: targetStatus === 'submitted' ? new Date().toISOString() : null,
            is_demo: false,
          },
          { onConflict: 'assignment_id,is_demo' },
        )
        .select('id, status, remarks')
        .single()

      if (subErr || !subData) {
        setError(subErr?.message || 'Failed to save submission state.')
        setSaving(false)
        return
      }

      // 2. Upsert student_subject_records
      const payload = rows.map((row) => {
        const cond = row.classesConducted === '' ? null : Number(row.classesConducted)
        const att = row.classesAttended === '' ? null : Number(row.classesAttended)
        const absent = cond != null && att != null ? cond - att : null
        const attPct = calculateAttendancePercentage(att, cond)

        const intM = row.internalMarks === '' ? null : Number(row.internalMarks)
        const assignM = row.assignmentMarks === '' ? null : Number(row.assignmentMarks)
        const extM = row.externalMarks === '' ? null : Number(row.externalMarks)

        const hasAnyMarks = intM != null || assignM != null || extM != null
        const totalM = hasAnyMarks ? (intM ?? 0) + (assignM ?? 0) + (extM ?? 0) : null

        const evalRes = evaluateSubjectResult(
          {
            subjectCode: selectedAssignment.subjects?.subject_code ?? '',
            subjectName: selectedAssignment.subjects?.subject_name ?? '',
            credits: subjectLimits?.credits ?? 0,
            maxTotalMarks: subjectLimits?.max_total_marks ?? 100,
            passingMarks: subjectLimits?.passing_marks ?? 40,
            maxInternalMarks: subjectLimits?.max_internal_marks ?? 50,
            maxExternalMarks: subjectLimits?.max_external_marks ?? 50,
            internalMarks: intM,
            assignmentMarks: assignM,
            externalMarks: extM,
            totalMarks: totalM,
          },
          gradingConfig,
        )

        return {
          student_id: row.studentId,
          submission_id: subData.id,
          academic_year_id: selectedAssignment.academic_year_id,
          semester_id: selectedAssignment.semester_id,
          section_id: selectedAssignment.section_id,
          subject_id: selectedAssignment.subject_id,
          classes_conducted: cond,
          classes_attended: att,
          classes_absent: absent,
          attendance_percentage: attPct,
          internal_marks: intM,
          assignment_marks: assignM,
          external_marks: extM,
          total_marks: totalM,
          result_status: evalRes.resultStatus,
          is_backlog: evalRes.isBacklog,
          is_approved: false,
          is_demo: false,
          updated_by: user.id,
        }
      })

      const { error: recErr } = await supabase
        .from('student_subject_records')
        .upsert(payload, {
          onConflict: 'student_id,subject_id,semester_id,academic_year_id,is_demo',
        })

      if (recErr) {
        setError(recErr.message)
        setSaving(false)
        return
      }

      await recordAuditLog({
        actorProfileId: user.id,
        actorRole: user.role,
        action:
          targetStatus === 'submitted'
            ? 'ACADEMIC_RECORD_SUBMITTED'
            : 'ACADEMIC_RECORD_SAVED_DRAFT',
        entityType: 'academic_submissions',
        entityId: subData.id,
        updatedValues: {
          subject_code: selectedAssignment.subjects?.subject_code,
          section: selectedAssignment.sections?.name,
          student_count: payload.length,
        },
      })

      setSuccess(
        targetStatus === 'submitted'
          ? 'Academic records submitted to HOD for approval.'
          : 'Draft saved successfully.',
      )
      await loadClassRecords()
    } finally {
      setSaving(false)
    }
  }

  const handleExportCsv = () => {
    if (!selectedAssignment) return
    const exportRows = rows.map((r) => {
      const cond = r.classesConducted === '' ? null : Number(r.classesConducted)
      const att = r.classesAttended === '' ? null : Number(r.classesAttended)
      return {
        USN: r.usn,
        Name: r.fullName,
        Conducted: r.classesConducted,
        Attended: r.classesAttended,
        'Attendance %': calculateAttendancePercentage(att, cond) ?? '',
        Internal: r.internalMarks,
        Assignment: r.assignmentMarks,
        External: r.externalMarks,
      }
    })
    const ws = XLSX.utils.json_to_sheet(exportRows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Marks')
    XLSX.writeFile(
      wb,
      `${selectedAssignment.subjects?.subject_code ?? 'subject'}_sec_${selectedAssignment.sections?.name ?? 'A'}.csv`,
    )
  }

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const buffer = await file.arrayBuffer()
    const wb = XLSX.read(buffer, { type: 'array' })
    const sheet = wb.Sheets[wb.SheetNames[0]]
    const parsed = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet)

    const validMap = new Map(rows.map((r) => [r.usn.toUpperCase(), r]))
    const maxInt = subjectLimits?.max_internal_marks ?? 50
    const maxAssign = subjectLimits?.max_assignment_marks ?? 50
    const maxExt = subjectLimits?.max_external_marks ?? 100

    const validRows: ImportPreview['validRows'] = []
    const errors: string[] = []

    parsed.forEach((item, idx) => {
      const rowNum = idx + 2
      const usn = String(item.USN ?? item.usn ?? '').trim().toUpperCase()
      if (!validMap.has(usn)) {
        errors.push(`Row ${rowNum}: USN "${usn}" is not in this section.`)
        return
      }
      const cond = item.Conducted !== undefined && item.Conducted !== '' ? Number(item.Conducted) : null
      const att = item.Attended !== undefined && item.Attended !== '' ? Number(item.Attended) : null
      const intM = item.Internal !== undefined && item.Internal !== '' ? Number(item.Internal) : null
      const assignM =
        item.Assignment !== undefined && item.Assignment !== '' ? Number(item.Assignment) : null
      const extM = item.External !== undefined && item.External !== '' ? Number(item.External) : null

      if (cond != null && att != null && att > cond) {
        errors.push(`Row ${rowNum} (${usn}): Attended (${att}) exceeds Conducted (${cond}).`)
        return
      }
      if (intM != null && (intM < 0 || intM > maxInt)) {
        errors.push(`Row ${rowNum} (${usn}): Internal marks (${intM}) out of range 0–${maxInt}.`)
        return
      }
      if (assignM != null && (assignM < 0 || assignM > maxAssign)) {
        errors.push(`Row ${rowNum} (${usn}): Assignment marks (${assignM}) out of range 0–${maxAssign}.`)
        return
      }
      if (extM != null && (extM < 0 || extM > maxExt)) {
        errors.push(`Row ${rowNum} (${usn}): External marks (${extM}) out of range 0–${maxExt}.`)
        return
      }

      validRows.push({
        usn,
        classesConducted: cond != null ? String(cond) : '',
        classesAttended: att != null ? String(att) : '',
        internalMarks: intM != null ? String(intM) : '',
        assignmentMarks: assignM != null ? String(assignM) : '',
        externalMarks: extM != null ? String(extM) : '',
      })
    })

    setImportPreview({ validRows, errors })
  }

  const applyImportPreview = () => {
    if (!importPreview) return
    const map = new Map(importPreview.validRows.map((v) => [v.usn, v]))
    setRows((prev) =>
      prev.map((row) => {
        const match = map.get(row.usn.toUpperCase())
        if (!match) return row
        return {
          ...row,
          classesConducted: match.classesConducted || row.classesConducted,
          classesAttended: match.classesAttended || row.classesAttended,
          internalMarks: match.internalMarks || row.internalMarks,
          assignmentMarks: match.assignmentMarks || row.assignmentMarks,
          externalMarks: match.externalMarks || row.externalMarks,
        }
      }),
    )
    setSuccess(`Applied ${importPreview.validRows.length} imported row(s). Click Save Draft or Submit to persist.`)
    setImportPreview(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Academic Data Entry
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Enter section-wise attendance, internal, assignment, and external marks for your
            assigned classes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleImportCsv}
            className="hidden"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={!selectedAssignment || isLocked}
          >
            <Upload className="h-4 w-4" />
            Import CSV
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportCsv}
            disabled={!selectedAssignment || rows.length === 0}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
        </div>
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

      {/* Class Selector */}
      <Card>
        <CardContent className="pt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 max-w-xl">
            <label htmlFor="class-select" className="text-xs font-medium text-muted-foreground block mb-1.5">
              Select Assigned Class
            </label>
            <select
              id="class-select"
              value={selectedAssignmentId}
              onChange={(e) => setSelectedAssignmentId(e.target.value)}
              className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
              disabled={loading || assignments.length === 0}
            >
              {assignments.length === 0 ? (
                <option value="">No active assignments found</option>
              ) : (
                assignments.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.subjects?.subject_code} — {a.subjects?.subject_name} | {a.semesters?.label} | Sec{' '}
                    {a.sections?.name} ({a.academic_years?.year_label})
                  </option>
                ))
              )}
            </select>
          </div>

          {submission && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Status:</span>
              <Badge
                variant={
                  submission.status === 'approved'
                    ? 'success'
                    : submission.status === 'rejected'
                      ? 'destructive'
                      : 'warning'
                }
                className="uppercase"
              >
                {submission.status}
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {submission?.status === 'rejected' && submission.remarks && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-xs">Rejected by Reviewer</p>
            <p className="text-xs mt-0.5">{submission.remarks}</p>
          </div>
        </Alert>
      )}

      {isLocked && (
        <Alert variant="info">
          <Lock className="h-4 w-4 shrink-0 mt-0.5" />
          <span className="text-xs">
            Records are currently <strong>{submission?.status}</strong> and locked from faculty
            editing.
          </span>
        </Alert>
      )}

      {/* Mode Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['all', 'Combined Sheet'],
            ['attendance', 'Attendance'],
            ['internal', 'Internal Marks'],
            ['assignment', 'Assignment Marks'],
            ['external', 'External Marks'],
          ] as [EntryTab, string][]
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

      {/* Entry Table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Section Students ({rows.length})
          </CardTitle>
          <CardDescription>
            Max Limits — Internal: {subjectLimits?.max_internal_marks ?? 50} · Assignment:{' '}
            {subjectLimits?.max_assignment_marks ?? 0} · External:{' '}
            {subjectLimits?.max_external_marks ?? 50} · Total:{' '}
            {subjectLimits?.max_total_marks ?? 100}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingClass ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading students and existing records...
            </div>
          ) : rows.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No active students found in this section and semester.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                      <th className="py-2.5 px-2">USN</th>
                      <th className="py-2.5 px-2">Student Name</th>
                      {(activeTab === 'all' || activeTab === 'attendance') && (
                        <>
                          <th className="py-2.5 px-2">Conducted</th>
                          <th className="py-2.5 px-2">Attended</th>
                          <th className="py-2.5 px-2">Absent</th>
                          <th className="py-2.5 px-2">Att %</th>
                        </>
                      )}
                      {(activeTab === 'all' || activeTab === 'internal') && (
                        <th className="py-2.5 px-2">
                          Internal (/{subjectLimits?.max_internal_marks ?? 50})
                        </th>
                      )}
                      {(activeTab === 'all' || activeTab === 'assignment') && (
                        <th className="py-2.5 px-2">
                          Assign (/{subjectLimits?.max_assignment_marks ?? 0})
                        </th>
                      )}
                      {(activeTab === 'all' || activeTab === 'external') && (
                        <th className="py-2.5 px-2">
                          External (/{subjectLimits?.max_external_marks ?? 50})
                        </th>
                      )}
                      <th className="py-2.5 px-2">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((row) => {
                      const cond = row.classesConducted === '' ? null : Number(row.classesConducted)
                      const att = row.classesAttended === '' ? null : Number(row.classesAttended)
                      const absent = cond != null && att != null && cond >= att ? cond - att : null
                      const attPct = calculateAttendancePercentage(att, cond)

                      const intM = row.internalMarks === '' ? null : Number(row.internalMarks)
                      const assignM =
                        row.assignmentMarks === '' ? null : Number(row.assignmentMarks)
                      const extM = row.externalMarks === '' ? null : Number(row.externalMarks)
                      const totalM =
                        intM != null || assignM != null || extM != null
                          ? (intM ?? 0) + (assignM ?? 0) + (extM ?? 0)
                          : null

                      return (
                        <tr key={row.studentId} className="hover:bg-secondary/30">
                          <td className="py-2 px-2 font-mono text-xs font-medium">{row.usn}</td>
                          <td className="py-2 px-2 text-xs">{row.fullName}</td>

                          {(activeTab === 'all' || activeTab === 'attendance') && (
                            <>
                              <td className="py-2 px-2 w-24">
                                <Input
                                  type="number"
                                  min={0}
                                  value={row.classesConducted}
                                  disabled={isLocked}
                                  onChange={(e) =>
                                    updateRow(row.studentId, 'classesConducted', e.target.value)
                                  }
                                  className="h-8 text-xs"
                                />
                              </td>
                              <td className="py-2 px-2 w-24">
                                <Input
                                  type="number"
                                  min={0}
                                  value={row.classesAttended}
                                  disabled={isLocked}
                                  onChange={(e) =>
                                    updateRow(row.studentId, 'classesAttended', e.target.value)
                                  }
                                  className="h-8 text-xs"
                                />
                              </td>
                              <td className="py-2 px-2 text-xs text-muted-foreground">
                                {absent ?? '—'}
                              </td>
                              <td className="py-2 px-2 text-xs font-medium">
                                {attPct != null ? `${attPct}%` : '—'}
                              </td>
                            </>
                          )}

                          {(activeTab === 'all' || activeTab === 'internal') && (
                            <td className="py-2 px-2 w-24">
                              <Input
                                type="number"
                                min={0}
                                max={subjectLimits?.max_internal_marks ?? 50}
                                value={row.internalMarks}
                                disabled={isLocked}
                                onChange={(e) =>
                                  updateRow(row.studentId, 'internalMarks', e.target.value)
                                }
                                className="h-8 text-xs"
                              />
                            </td>
                          )}

                          {(activeTab === 'all' || activeTab === 'assignment') && (
                            <td className="py-2 px-2 w-24">
                              <Input
                                type="number"
                                min={0}
                                max={subjectLimits?.max_assignment_marks ?? 50}
                                value={row.assignmentMarks}
                                disabled={isLocked}
                                onChange={(e) =>
                                  updateRow(row.studentId, 'assignmentMarks', e.target.value)
                                }
                                className="h-8 text-xs"
                              />
                            </td>
                          )}

                          {(activeTab === 'all' || activeTab === 'external') && (
                            <td className="py-2 px-2 w-24">
                              <Input
                                type="number"
                                min={0}
                                max={subjectLimits?.max_external_marks ?? 100}
                                value={row.externalMarks}
                                disabled={isLocked}
                                onChange={(e) =>
                                  updateRow(row.studentId, 'externalMarks', e.target.value)
                                }
                                className="h-8 text-xs"
                              />
                            </td>
                          )}

                          <td className="py-2 px-2 text-xs font-semibold">
                            {totalM != null ? totalM : '—'}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-4 mt-4 border-t border-border">
                <Button
                  variant="outline"
                  onClick={() => handleSave('draft')}
                  disabled={saving || isLocked}
                >
                  <Save className="h-4 w-4" />
                  {saving ? 'Saving...' : 'Save Draft'}
                </Button>
                <Button
                  onClick={() => handleSave('submitted')}
                  disabled={saving || isLocked}
                >
                  <Send className="h-4 w-4" />
                  Submit for Approval
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* CSV Import Confirmation Modal */}
      {importPreview && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg max-h-[85vh] overflow-y-auto shadow-lg">
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="text-base">Confirm CSV Import</CardTitle>
                <CardDescription>
                  Valid rows: {importPreview.validRows.length} · Invalid rows:{' '}
                  {importPreview.errors.length}
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setImportPreview(null)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {importPreview.errors.length > 0 && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div className="text-xs space-y-1">
                    <p className="font-semibold">Validation Errors:</p>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {importPreview.errors.slice(0, 8).map((err, i) => (
                        <li key={i}>{err}</li>
                      ))}
                    </ul>
                  </div>
                </Alert>
              )}

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setImportPreview(null)}>
                  Cancel
                </Button>
                <Button
                  onClick={applyImportPreview}
                  disabled={importPreview.validRows.length === 0}
                >
                  Apply {importPreview.validRows.length} Valid Row(s)
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
