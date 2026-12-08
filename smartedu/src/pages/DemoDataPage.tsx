import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Info,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'
import {
  calculateAttendancePercentage,
  calculateSemesterSgpa,
  evaluateSubjectResult,
  type GradingConfiguration,
  type SubjectEvaluationInput,
} from '@/lib/academicCalc'
import { recordAuditLog } from '@/lib/audit'
import { evaluateStudentAnalytics } from '@/lib/riskEngine'
import { supabase } from '@/lib/supabase'
import type {
  AcademicYearRow,
  DepartmentRow,
  SectionRow,
  SemesterRow,
  SubjectRow,
} from '@/types/academic'

interface DemoBatchRow {
  id: string
  batch_label: string
  description: string | null
  record_count: number
  is_active: boolean
  created_at: string
}

const DEMO_NAMES = [
  'Aarav Kulkarni',
  'Ananya Patil',
  'Rohan Deshmukh',
  'Sneha Joshi',
  'Karthik Shetty',
  'Meera Nair',
  'Arjun Gowda',
  'Divya Reddy',
  'Nikhil Bhat',
  'Tanvi Rao',
  'Varun Verma',
  'Isha Menon',
]

export function DemoDataPage() {
  const { user } = useAuth()
  const [batches, setBatches] = useState<DemoBatchRow[]>([])
  const [demoStudents, setDemoStudents] = useState<Record<string, unknown>[]>([])
  const [demoPredictions, setDemoPredictions] = useState<Record<string, unknown>[]>([])

  const [department, setDepartment] = useState<DepartmentRow | null>(null)
  const [years, setYears] = useState<AcademicYearRow[]>([])
  const [semesters, setSemesters] = useState<SemesterRow[]>([])
  const [sections, setSections] = useState<SectionRow[]>([])
  const [subjects, setSubjects] = useState<SubjectRow[]>([])
  const [gradingConfig, setGradingConfig] = useState<GradingConfiguration | null>(null)

  const [batchLabel, setBatchLabel] = useState('Demo Batch — Sem 3 (Sec A/B/C)')
  const [selectedSemId, setSelectedSemId] = useState('')
  const [studentsPerSection, setStudentsPerSection] = useState('4')

  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)

    const [deptRes, yrRes, semRes, secRes, subRes, gradeRes, batchRes, stuRes, predRes] =
      await Promise.all([
        supabase.from('departments').select('*').eq('code', 'CSE').maybeSingle(),
        supabase.from('academic_years').select('*').order('year_label', { ascending: false }),
        supabase.from('semesters').select('*').order('semester_number'),
        supabase.from('sections').select('*').eq('is_active', true).order('name'),
        supabase
          .from('subjects')
          .select('*, subject_credits(*)')
          .eq('is_active', true)
          .order('subject_code'),
        supabase.from('grading_configurations').select('*').maybeSingle(),
        supabase.from('demo_data_batches').select('*').order('created_at', { ascending: false }),
        supabase
          .from('students')
          .select('*, sections(name)')
          .eq('is_demo', true)
          .order('usn'),
        supabase
          .from('performance_predictions')
          .select('*, students(usn, full_name)')
          .eq('is_demo', true)
          .order('risk_score', { ascending: false }),
      ])

    if (batchRes.error) setError(batchRes.error.message)

    const loadedSems = (semRes.data as SemesterRow[] | null) ?? []
    setDepartment((deptRes.data as DepartmentRow | null) ?? null)
    setYears((yrRes.data as AcademicYearRow[] | null) ?? [])
    setSemesters(loadedSems)
    setSections((secRes.data as SectionRow[] | null) ?? [])
    setSubjects((subRes.data as SubjectRow[] | null) ?? [])
    setGradingConfig((gradeRes.data as GradingConfiguration | null) ?? null)
    setBatches((batchRes.data as DemoBatchRow[] | null) ?? [])
    setDemoStudents((stuRes.data as Record<string, unknown>[] | null) ?? [])
    setDemoPredictions((predRes.data as Record<string, unknown>[] | null) ?? [])

    setSelectedSemId((prev) => prev || loadedSems[2]?.id || loadedSems[0]?.id || '')
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const demoRiskSummary = useMemo(() => {
    const high = demoPredictions.filter((p) => p.risk_level === 'High Risk').length
    const med = demoPredictions.filter((p) => p.risk_level === 'Medium Risk').length
    const low = demoPredictions.filter((p) => p.risk_level === 'Low Risk').length
    return { high, med, low }
  }, [demoPredictions])

  const handleGenerateDemoBatch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !department || !user) return
    setError(null)
    setSuccess(null)

    const perSec = Math.min(10, Math.max(1, Number(studentsPerSection) || 4))
    const targetSem = semesters.find((s) => s.id === selectedSemId) ?? semesters[0]
    const currentYear = years.find((y) => y.is_current) ?? years[0]

    if (!targetSem || !currentYear || sections.length === 0) {
      setError('Academic year, semesters, and sections must be configured first.')
      return
    }

    const semSubjects = subjects.filter((s) => s.semester_id === targetSem.id)
    setGenerating(true)

    try {
      // 1. Create batch record
      const { data: batch, error: batchErr } = await supabase
        .from('demo_data_batches')
        .insert({
          batch_label: batchLabel.trim() || `Demo Batch (${new Date().toLocaleDateString()})`,
          description: `Synthetic DEMO DATA for ${targetSem.label} across sections ${sections
            .map((s) => s.name)
            .join(', ')}`,
          created_by: user.id,
          record_count: perSec * sections.length,
          is_active: true,
        })
        .select('id')
        .single()

      if (batchErr || !batch) {
        setError(batchErr?.message || 'Failed to create demo batch.')
        setGenerating(false)
        return
      }

      const suffixSeed = Math.floor(700 + Math.random() * 200)
      let studentCounter = 0

      for (const sec of sections) {
        for (let i = 0; i < perSec; i++) {
          studentCounter += 1
          const numStr = String(suffixSeed + studentCounter).padStart(3, '0')
          const usn = `3VC24CS${numStr}`
          const name = `${DEMO_NAMES[(studentCounter - 1) % DEMO_NAMES.length]} (DEMO)`

          const { data: stuRow, error: stuErr } = await supabase
            .from('students')
            .insert({
              usn,
              full_name: name,
              department_id: department.id,
              admission_year: 2024,
              academic_batch: '2024–25',
              current_semester: targetSem.semester_number,
              section_id: sec.id,
              academic_year_id: currentYear.id,
              academic_status: 'active',
              is_demo: true,
              demo_batch_id: batch.id,
            })
            .select('id')
            .single()

          if (stuErr || !stuRow) continue

          // Performance tier variation: high, average, or at-risk
          const tier = i % 3 // 0 = strong, 1 = average, 2 = at-risk
          const conducted = 40
          const attended = tier === 0 ? 37 : tier === 1 ? 31 : 23
          const attPct = calculateAttendancePercentage(attended, conducted) ?? 75

          const evalInputs: SubjectEvaluationInput[] = []
          for (const sub of semSubjects) {
            const rawCred = sub.subject_credits
            const cred = Array.isArray(rawCred) ? rawCred[0] : rawCred
            const maxInt = cred?.max_internal_marks ?? 50
            const maxAssign = cred?.max_assignment_marks ?? 0
            const maxExt = cred?.max_external_marks ?? 50
            const maxTot = cred?.max_total_marks ?? 100
            const passMarks = cred?.passing_marks ?? 40

            const factor = tier === 0 ? 0.88 : tier === 1 ? 0.65 : 0.34
            const intM = Math.round(maxInt * factor)
            const assignM = Math.round(maxAssign * factor)
            const extM = Math.round(maxExt * factor)
            const totalM = intM + assignM + extM

            const evalRes = evaluateSubjectResult(
              {
                subjectCode: sub.subject_code,
                subjectName: sub.subject_name,
                credits: cred?.credits ?? 4,
                maxTotalMarks: maxTot,
                passingMarks: passMarks,
                maxInternalMarks: maxInt,
                maxExternalMarks: maxExt,
                internalMarks: intM,
                assignmentMarks: assignM,
                externalMarks: extM,
                totalMarks: totalM,
              },
              gradingConfig,
            )

            await supabase.from('student_subject_records').insert({
              student_id: stuRow.id,
              academic_year_id: currentYear.id,
              semester_id: targetSem.id,
              section_id: sec.id,
              subject_id: sub.id,
              classes_conducted: conducted,
              classes_attended: attended,
              classes_absent: conducted - attended,
              attendance_percentage: attPct,
              internal_marks: intM,
              assignment_marks: assignM,
              external_marks: extM,
              total_marks: totalM,
              result_status: evalRes.resultStatus,
              is_backlog: evalRes.isBacklog,
              is_approved: true,
              is_demo: true,
              demo_batch_id: batch.id,
            })

            evalInputs.push({
              subjectCode: sub.subject_code,
              subjectName: sub.subject_name,
              credits: cred?.credits ?? 4,
              maxTotalMarks: maxTot,
              passingMarks: passMarks,
              maxInternalMarks: maxInt,
              maxExternalMarks: maxExt,
              internalMarks: intM,
              assignmentMarks: assignM,
              externalMarks: extM,
              totalMarks: totalM,
            })
          }

          const sgpaRes = calculateSemesterSgpa(evalInputs, gradingConfig)
          const backlogs = tier === 2 ? Math.max(1, semSubjects.length > 0 ? 1 : 0) : 0

          await supabase.from('student_academic_records').insert({
            student_id: stuRow.id,
            academic_year_id: currentYear.id,
            semester_id: targetSem.id,
            section_id: sec.id,
            sgpa: sgpaRes.sgpa,
            cgpa: sgpaRes.sgpa,
            avg_attendance: attPct,
            backlog_count: backlogs,
            total_credits_registered: sgpaRes.totalCredits,
            total_credits_earned: sgpaRes.earnedCredits,
            is_approved: true,
            is_demo: true,
            demo_batch_id: batch.id,
          })

          const predRes = evaluateStudentAnalytics({
            previousSgpa: null,
            currentSgpa: sgpaRes.sgpa,
            cgpa: sgpaRes.sgpa,
            avgAttendance: attPct,
            avgInternalPct: tier === 0 ? 88 : tier === 1 ? 65 : 34,
            avgAssignmentPct: null,
            backlogCount: backlogs,
          })

          await supabase.from('performance_predictions').insert({
            student_id: stuRow.id,
            academic_year_id: currentYear.id,
            semester_id: targetSem.id,
            performance_category: predRes.performanceCategory,
            risk_level: predRes.riskLevel,
            risk_score: predRes.riskScore,
            reasons: predRes.riskReasons,
            indicators: {
              sgpa: sgpaRes.sgpa,
              avg_attendance: attPct,
              backlog_count: backlogs,
              is_demo: true,
            },
            recommended_intervention: predRes.recommendedIntervention,
            is_demo: true,
            demo_batch_id: batch.id,
          })
        }
      }

      await recordAuditLog({
        actorProfileId: user.id,
        actorRole: user.role,
        action: 'DEMO_DATA_CREATED',
        entityType: 'demo_data_batches',
        entityId: batch.id,
        updatedValues: { student_count: studentCounter, semester: targetSem.label },
      })

      setSuccess(
        `Generated isolated DEMO DATA batch with ${studentCounter} synthetic students across Sections ${sections
          .map((s) => s.name)
          .join(', ')}. Real academic records were not affected.`,
      )
      await loadData()
    } finally {
      setGenerating(false)
    }
  }

  const handleDeleteBatch = async (batch: DemoBatchRow) => {
    if (!supabase || !user) return
    setDeletingId(batch.id)
    setError(null)
    setSuccess(null)

    // Delete explicitly scoped to is_demo = true + demo_batch_id
    await supabase
      .from('performance_predictions')
      .delete()
      .eq('demo_batch_id', batch.id)
      .eq('is_demo', true)
    await supabase
      .from('student_academic_records')
      .delete()
      .eq('demo_batch_id', batch.id)
      .eq('is_demo', true)
    await supabase
      .from('student_subject_records')
      .delete()
      .eq('demo_batch_id', batch.id)
      .eq('is_demo', true)
    await supabase.from('students').delete().eq('demo_batch_id', batch.id).eq('is_demo', true)

    const { error: delErr } = await supabase
      .from('demo_data_batches')
      .delete()
      .eq('id', batch.id)

    setDeletingId(null)

    if (delErr) {
      setError(delErr.message)
      return
    }

    await recordAuditLog({
      actorProfileId: user.id,
      actorRole: user.role,
      action: 'DEMO_DATA_DELETED',
      entityType: 'demo_data_batches',
      entityId: batch.id,
      previousValues: { batch_label: batch.batch_label },
    })

    setSuccess(`Deleted demo batch "${batch.batch_label}". Real academic records remain untouched.`)
    await loadData()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Demo Data Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Generate and clear isolated synthetic DEMO DATA batches without affecting real college
            records.
          </p>
        </div>
        <Badge variant="warning">ISOLATED DEMO ENVIRONMENT</Badge>
      </div>

      <Alert variant="warning">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <span className="text-xs">
          <strong>Strict Data Separation:</strong> All records created here are tagged{' '}
          <code className="font-mono">is_demo = true</code> and excluded from official dashboards,
          predictions, and reports.{' '}
          {(!gradingConfig || !gradingConfig.is_verified) &&
            'Note: Grading rules are not yet verified, so SGPA/CGPA on demo records will remain Pending.'}
        </span>
      </Alert>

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

      {/* Generator Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Generate Synthetic Demo Batch</CardTitle>
          <CardDescription>
            Creates synthetic students across active Sections ({sections.map((s) => s.name).join(', ')})
            with attendance, marks, and risk assessments.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleGenerateDemoBatch} className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="demo-label">Batch Label</Label>
              <Input
                id="demo-label"
                value={batchLabel}
                onChange={(e) => setBatchLabel(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="demo-sem">Target Semester</Label>
              <select
                id="demo-sem"
                value={selectedSemId}
                onChange={(e) => setSelectedSemId(e.target.value)}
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
              <Label htmlFor="demo-count">Students per Section (1–10)</Label>
              <Input
                id="demo-count"
                type="number"
                min={1}
                max={10}
                value={studentsPerSection}
                onChange={(e) => setStudentsPerSection(e.target.value)}
              />
            </div>

            <div className="sm:col-span-3 flex justify-end">
              <Button type="submit" disabled={generating}>
                {generating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {generating ? 'Generating Demo Batch...' : 'Load Demo Data Batch'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Active Demo Batches */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Database className="h-4 w-4 text-primary" />
            Demo Data Batches ({batches.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-6">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading demo batches...
            </div>
          ) : batches.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">No demo batches loaded.</p>
          ) : (
            <div className="divide-y divide-border">
              {batches.map((b) => (
                <div key={b.id} className="py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{b.batch_label}</span>
                      <Badge variant="warning">DEMO DATA</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {b.description} · Created {new Date(b.created_at).toLocaleString()}
                    </p>
                  </div>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={deletingId === b.id}
                    onClick={() => handleDeleteBatch(b)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    {deletingId === b.id ? 'Deleting...' : 'Delete Batch'}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Separate Demo Analytics Preview */}
      {demoStudents.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Demo Analytics Preview ({demoStudents.length} Synthetic Students)
            </CardTitle>
            <CardDescription>
              DEMO DATA ONLY — High Risk: {demoRiskSummary.high} · Medium Risk:{' '}
              {demoRiskSummary.med} · Low Risk: {demoRiskSummary.low}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto max-h-64">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-border uppercase text-muted-foreground">
                    <th className="py-2 px-3">USN</th>
                    <th className="py-2 px-3">Name</th>
                    <th className="py-2 px-3">Category</th>
                    <th className="py-2 px-3">Risk Level</th>
                    <th className="py-2 px-3">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {demoPredictions.map((p) => {
                    const stu = p.students as { usn?: string; full_name?: string } | null
                    return (
                      <tr key={String(p.id)}>
                        <td className="py-2 px-3 font-mono">{stu?.usn ?? '—'}</td>
                        <td className="py-2 px-3">{stu?.full_name ?? '—'}</td>
                        <td className="py-2 px-3">{String(p.performance_category)}</td>
                        <td className="py-2 px-3">
                          <Badge
                            variant={
                              p.risk_level === 'High Risk'
                                ? 'destructive'
                                : p.risk_level === 'Medium Risk'
                                  ? 'warning'
                                  : 'success'
                            }
                          >
                            {String(p.risk_level)}
                          </Badge>
                        </td>
                        <td className="py-2 px-3">{String(p.risk_score)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
