import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Loader2,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'
import {
  calculateCumulativeCgpa,
  calculateSemesterSgpa,
  type GradingConfiguration,
  type SubjectEvaluationInput,
} from '@/lib/academicCalc'
import { recordAuditLog } from '@/lib/audit'
import { supabase } from '@/lib/supabase'

interface SubmissionRow {
  id: string
  assignment_id: string
  faculty_id: string
  academic_year_id: string
  semester_id: string
  section_id: string
  subject_id: string
  status: 'draft' | 'submitted' | 'approved' | 'rejected'
  submitted_at: string | null
  remarks: string | null
  faculty?: { full_name: string; faculty_code: string } | null
  subjects?: { subject_code: string; subject_name: string } | null
  semesters?: { semester_number: number; label: string } | null
  sections?: { name: string } | null
  academic_years?: { year_label: string } | null
}

interface PreviewRecordRow {
  id: string
  student_id: string
  attendance_percentage: number | null
  internal_marks: number | null
  assignment_marks: number | null
  external_marks: number | null
  total_marks: number | null
  result_status: string | null
  students?: { usn: string; full_name: string } | null
}

export function SubmissionReviewPage() {
  const { user } = useAuth()
  const [submissions, setSubmissions] = useState<SubmissionRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [inspecting, setInspecting] = useState<SubmissionRow | null>(null)
  const [previewRecords, setPreviewRecords] = useState<PreviewRecordRow[]>([])
  const [loadingPreview, setLoadingPreview] = useState(false)
  const [rejectRemarks, setRejectRemarks] = useState('')
  const [processing, setProcessing] = useState(false)

  const loadSubmissions = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error: fetchErr } = await supabase
      .from('academic_submissions')
      .select(
        '*, faculty(full_name, faculty_code), subjects(subject_code, subject_name), semesters(semester_number, label), sections(name), academic_years(year_label)',
      )
      .eq('is_demo', false)
      .order('updated_at', { ascending: false })

    if (fetchErr) setError(fetchErr.message)
    setSubmissions((data as SubmissionRow[] | null) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadSubmissions()
  }, [loadSubmissions])

  const openInspect = async (sub: SubmissionRow) => {
    if (!supabase) return
    setInspecting(sub)
    setRejectRemarks('')
    setLoadingPreview(true)

    const { data } = await supabase
      .from('student_subject_records')
      .select('id, student_id, attendance_percentage, internal_marks, assignment_marks, external_marks, total_marks, result_status, students(usn, full_name)')
      .eq('submission_id', sub.id)
      .order('created_at')

    setPreviewRecords((data as PreviewRecordRow[] | null) ?? [])
    setLoadingPreview(false)
  }

  const recomputeSemesterSummaries = async (sub: SubmissionRow, studentIds: string[]) => {
    if (!supabase || studentIds.length === 0) return

    const { data: gradeData } = await supabase
      .from('grading_configurations')
      .select('*')
      .maybeSingle()
    const gradingConfig = (gradeData as GradingConfiguration | null) ?? null

    for (const studentId of studentIds) {
      const { data: stuSubs } = await supabase
        .from('student_subject_records')
        .select(
          '*, subjects(subject_code, subject_name, subject_credits(*))',
        )
        .eq('student_id', studentId)
        .eq('semester_id', sub.semester_id)
        .eq('academic_year_id', sub.academic_year_id)
        .eq('is_approved', true)
        .eq('is_demo', false)

      const records = (stuSubs as Record<string, unknown>[] | null) ?? []
      if (records.length === 0) continue

      const evalInputs: SubjectEvaluationInput[] = records.map((r) => {
        const subj = r.subjects as Record<string, unknown> | null
        const rawCred = subj?.subject_credits
        const cred = Array.isArray(rawCred) ? rawCred[0] : rawCred
        return {
          subjectCode: String(subj?.subject_code ?? ''),
          subjectName: String(subj?.subject_name ?? ''),
          credits: Number((cred as Record<string, unknown> | undefined)?.credits ?? 0),
          maxTotalMarks: Number((cred as Record<string, unknown> | undefined)?.max_total_marks ?? 100),
          passingMarks: Number((cred as Record<string, unknown> | undefined)?.passing_marks ?? 40),
          maxInternalMarks: Number((cred as Record<string, unknown> | undefined)?.max_internal_marks ?? 50),
          maxExternalMarks: Number((cred as Record<string, unknown> | undefined)?.max_external_marks ?? 50),
          internalMarks: r.internal_marks != null ? Number(r.internal_marks) : null,
          assignmentMarks: r.assignment_marks != null ? Number(r.assignment_marks) : null,
          externalMarks: r.external_marks != null ? Number(r.external_marks) : null,
          totalMarks: r.total_marks != null ? Number(r.total_marks) : null,
        }
      })

      const sgpaRes = calculateSemesterSgpa(evalInputs, gradingConfig)
      const attValues = records
        .map((r) => (r.attendance_percentage != null ? Number(r.attendance_percentage) : null))
        .filter((v): v is number => v != null)
      const avgAtt =
        attValues.length > 0
          ? Number((attValues.reduce((a, b) => a + b, 0) / attValues.length).toFixed(2))
          : null
      const backlogs = records.filter((r) => Boolean(r.is_backlog)).length

      // Upsert semester summary
      await supabase.from('student_academic_records').upsert(
        {
          student_id: studentId,
          academic_year_id: sub.academic_year_id,
          semester_id: sub.semester_id,
          section_id: sub.section_id,
          sgpa: sgpaRes.sgpa,
          avg_attendance: avgAtt,
          backlog_count: backlogs,
          total_credits_registered: sgpaRes.totalCredits,
          total_credits_earned: sgpaRes.earnedCredits,
          is_approved: true,
          is_demo: false,
          calculation_details: {
            sgpa_status: sgpaRes.status,
            message: sgpaRes.message,
            breakdown: sgpaRes.breakdown,
          },
        },
        { onConflict: 'student_id,semester_id,academic_year_id,is_demo' },
      )

      // Recompute CGPA across approved semesters
      const { data: allSemRows } = await supabase
        .from('student_academic_records')
        .select('id, sgpa, total_credits_registered, is_approved, semesters(semester_number)')
        .eq('student_id', studentId)
        .eq('is_approved', true)
        .eq('is_demo', false)

      const cgpaRes = calculateCumulativeCgpa(
        ((allSemRows as Record<string, unknown>[] | null) ?? []).map((row) => ({
          semesterNumber: Number(
            (row.semesters as { semester_number?: number } | null)?.semester_number ?? 0,
          ),
          sgpa: row.sgpa != null ? Number(row.sgpa) : null,
          creditsRegistered: Number(row.total_credits_registered ?? 0),
          isApproved: Boolean(row.is_approved),
        })),
      )

      if (cgpaRes.cgpa != null) {
        await supabase
          .from('student_academic_records')
          .update({
            cgpa: cgpaRes.cgpa,
            included_semesters: cgpaRes.includedSemesters,
          })
          .eq('student_id', studentId)
          .eq('semester_id', sub.semester_id)
          .eq('academic_year_id', sub.academic_year_id)
          .eq('is_demo', false)
      }
    }
  }

  const handleDecision = async (decision: 'approved' | 'rejected') => {
    if (!supabase || !inspecting || !user) return
    setError(null)
    setSuccess(null)

    if (decision === 'rejected' && !rejectRemarks.trim()) {
      setError('Please enter remarks explaining why the submission is rejected.')
      return
    }

    setProcessing(true)

    const { error: subErr } = await supabase
      .from('academic_submissions')
      .update({
        status: decision,
        remarks: decision === 'rejected' ? rejectRemarks.trim() : null,
      })
      .eq('id', inspecting.id)

    if (subErr) {
      setProcessing(false)
      setError(subErr.message)
      return
    }

    await supabase.from('academic_approvals').insert({
      submission_id: inspecting.id,
      reviewed_by: user.id,
      decision,
      comments: decision === 'rejected' ? rejectRemarks.trim() : 'Approved by HOD',
    })

    if (decision === 'approved') {
      await supabase
        .from('student_subject_records')
        .update({ is_approved: true })
        .eq('submission_id', inspecting.id)

      const studentIds = previewRecords.map((r) => r.student_id)
      await recomputeSemesterSummaries(inspecting, studentIds)
    }

    // Notify submitting faculty in-app
    const { data: facRow } = await supabase
      .from('faculty')
      .select('profile_id, official_email')
      .eq('id', inspecting.faculty_id)
      .maybeSingle()

    if (facRow?.profile_id) {
      await supabase.from('notifications').insert({
        recipient_profile_id: facRow.profile_id,
        recipient_email: facRow.official_email ?? '',
        title:
          decision === 'approved'
            ? 'Academic Submission Approved'
            : 'Academic Submission Rejected',
        subject:
          decision === 'approved'
            ? 'Academic Submission Approved'
            : 'Academic Submission Rejected',
        body:
          decision === 'approved'
            ? `${inspecting.subjects?.subject_code ?? ''} (${inspecting.sections?.name ?? ''}) was approved by HOD.`
            : `${inspecting.subjects?.subject_code ?? ''} (${inspecting.sections?.name ?? ''}) was rejected: ${rejectRemarks.trim()}`,
        channel: 'in_app',
        notification_type: 'submission',
        related_record_id: inspecting.id,
        related_route: '/academic-entry',
        status: 'Sent',
        created_by: user.id,
      })
    }

    await recordAuditLog({
      actorProfileId: user.id,
      actorRole: user.role,
      action:
        decision === 'approved'
          ? 'ACADEMIC_SUBMISSION_APPROVED'
          : 'ACADEMIC_SUBMISSION_REJECTED',
      entityType: 'academic_submissions',
      entityId: inspecting.id,
      reason: decision === 'rejected' ? rejectRemarks.trim() : undefined,
      updatedValues: { status: decision },
    })

    setProcessing(false)
    setInspecting(null)
    setSuccess(`Submission ${decision} successfully.`)
    await loadSubmissions()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Academic Submission Review
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Review faculty-submitted attendance and marks. Approved records become official and
          protected.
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

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Submissions ({submissions.length})</CardTitle>
          <CardDescription>Click Inspect to review marks and approve or reject.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading submissions...
            </div>
          ) : submissions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No academic submissions yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="py-3 px-3">Subject</th>
                    <th className="py-3 px-3">Faculty</th>
                    <th className="py-3 px-3">Class</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {submissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-secondary/40">
                      <td className="py-3 px-3">
                        <span className="font-mono text-xs mr-1.5">
                          {sub.subjects?.subject_code}
                        </span>
                        <span className="font-medium">{sub.subjects?.subject_name}</span>
                      </td>
                      <td className="py-3 px-3">{sub.faculty?.full_name ?? '—'}</td>
                      <td className="py-3 px-3 text-xs text-muted-foreground">
                        {sub.semesters?.label} · Sec {sub.sections?.name} ·{' '}
                        {sub.academic_years?.year_label}
                      </td>
                      <td className="py-3 px-3">
                        <Badge
                          variant={
                            sub.status === 'approved'
                              ? 'success'
                              : sub.status === 'rejected'
                                ? 'destructive'
                                : sub.status === 'submitted'
                                  ? 'warning'
                                  : 'secondary'
                          }
                          className="uppercase"
                        >
                          {sub.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <Button variant="outline" size="sm" onClick={() => openInspect(sub)}>
                          <Eye className="h-3.5 w-3.5" />
                          Inspect
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {inspecting && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-lg">
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="text-base">
                  Review: {inspecting.subjects?.subject_code} — {inspecting.subjects?.subject_name}
                </CardTitle>
                <CardDescription>
                  {inspecting.semesters?.label} · Section {inspecting.sections?.name} · Faculty:{' '}
                  {inspecting.faculty?.full_name}
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setInspecting(null)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              {loadingPreview ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground py-6">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Loading student records...
                </div>
              ) : (
                <div className="overflow-x-auto max-h-72 border border-border rounded-lg">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-secondary/50 sticky top-0">
                      <tr className="border-b border-border uppercase text-muted-foreground">
                        <th className="py-2 px-3">USN</th>
                        <th className="py-2 px-3">Name</th>
                        <th className="py-2 px-3">Att %</th>
                        <th className="py-2 px-3">Internal</th>
                        <th className="py-2 px-3">Assign</th>
                        <th className="py-2 px-3">External</th>
                        <th className="py-2 px-3">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {previewRecords.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2 px-3 font-mono">{r.students?.usn}</td>
                          <td className="py-2 px-3">{r.students?.full_name}</td>
                          <td className="py-2 px-3">
                            {r.attendance_percentage != null ? `${r.attendance_percentage}%` : '—'}
                          </td>
                          <td className="py-2 px-3">{r.internal_marks ?? '—'}</td>
                          <td className="py-2 px-3">{r.assignment_marks ?? '—'}</td>
                          <td className="py-2 px-3">{r.external_marks ?? '—'}</td>
                          <td className="py-2 px-3 font-semibold">{r.total_marks ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {inspecting.status === 'submitted' && (
                <div className="space-y-3 pt-2 border-t border-border">
                  <div className="space-y-1.5">
                    <Label htmlFor="reject-remarks">Rejection Remarks (required if rejecting)</Label>
                    <Input
                      id="reject-remarks"
                      placeholder="Specify correction needed..."
                      value={rejectRemarks}
                      onChange={(e) => setRejectRemarks(e.target.value)}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="destructive"
                      disabled={processing}
                      onClick={() => handleDecision('rejected')}
                    >
                      <ThumbsDown className="h-4 w-4" />
                      Reject
                    </Button>
                    <Button disabled={processing} onClick={() => handleDecision('approved')}>
                      <ThumbsUp className="h-4 w-4" />
                      Approve & Finalize
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
