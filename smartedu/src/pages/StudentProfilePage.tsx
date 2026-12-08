import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ArrowLeft, GraduationCap, Loader2 } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { COLLEGE_CONFIG } from '@/config/college'
import { supabase } from '@/lib/supabase'
import type { StudentRow } from '@/types/academic'

interface AcademicHistoryRow {
  id: string
  sgpa: number | null
  cgpa: number | null
  avg_attendance: number | null
  backlog_count: number
  is_approved: boolean
  semesters?: { semester_number: number; label: string } | null
  academic_years?: { year_label: string } | null
}

interface SubjectHistoryRow {
  id: string
  attendance_percentage: number | null
  internal_marks: number | null
  assignment_marks: number | null
  external_marks: number | null
  total_marks: number | null
  result_status: string | null
  is_backlog: boolean
  subjects?: { subject_code: string; subject_name: string } | null
  semesters?: { semester_number: number } | null
}

interface PredictionHistoryRow {
  id: string
  performance_category: string
  risk_level: string
  risk_score: number
  reasons: string[]
  recommended_intervention: string | null
  created_at: string
  semesters?: { label: string } | null
}

interface InterventionHistoryRow {
  id: string
  intervention_type: string
  reason: string
  action_taken: string
  status: string
  follow_up_date: string | null
  outcome: string | null
  remarks: string | null
  intervention_date: string | null
  faculty?: { full_name: string } | null
}

export function StudentProfilePage() {
  const { usn } = useParams<{ usn: string }>()
  const navigate = useNavigate()

  const [student, setStudent] = useState<StudentRow | null>(null)
  const [semHistory, setSemHistory] = useState<AcademicHistoryRow[]>([])
  const [subjectHistory, setSubjectHistory] = useState<SubjectHistoryRow[]>([])
  const [predictions, setPredictions] = useState<PredictionHistoryRow[]>([])
  const [interventions, setInterventions] = useState<InterventionHistoryRow[]>([])
  const [dataMode, setDataMode] = useState<'real' | 'demo'>('real')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    const loadProfile = async () => {
      if (!supabase || !usn) {
        setLoading(false)
        return
      }
      setLoading(true)
      setError(null)

      const { data: stuData, error: stuErr } = await supabase
        .from('students')
        .select('*, sections(name), academic_years(year_label), departments(code, name)')
        .eq('usn', usn.toUpperCase())
        .maybeSingle()

      if (!mounted) return

      if (stuErr || !stuData) {
        setError(stuErr?.message || `Student with USN ${usn} not found or access restricted.`)
        setLoading(false)
        return
      }

      const typedStu = stuData as StudentRow
      setStudent(typedStu)

      const [semRes, subRes, predRes, intRes] = await Promise.all([
        supabase
          .from('student_academic_records')
          .select('*, semesters(semester_number, label), academic_years(year_label)')
          .eq('student_id', typedStu.id)
          .eq('is_demo', dataMode === 'demo')
          .order('created_at'),
        supabase
          .from('student_subject_records')
          .select('*, subjects(subject_code, subject_name), semesters(semester_number)')
          .eq('student_id', typedStu.id)
          .eq('is_demo', dataMode === 'demo')
          .order('created_at'),
        supabase
          .from('performance_predictions')
          .select('*, semesters(label)')
          .eq('student_id', typedStu.id)
          .eq('is_demo', dataMode === 'demo')
          .order('created_at', { ascending: false }),
        supabase
          .from('faculty_interventions')
          .select('*, faculty(full_name)')
          .eq('student_id', typedStu.id)
          .eq('is_demo', dataMode === 'demo')
          .order('created_at', { ascending: false }),
      ])

      if (!mounted) return
      setSemHistory((semRes.data as AcademicHistoryRow[] | null) ?? [])
      setSubjectHistory((subRes.data as SubjectHistoryRow[] | null) ?? [])
      setPredictions((predRes.data as PredictionHistoryRow[] | null) ?? [])
      setInterventions((intRes.data as InterventionHistoryRow[] | null) ?? [])
      setLoading(false)
    }

    void loadProfile()
    return () => {
      mounted = false
    }
  }, [usn, dataMode])

  const trendData = useMemo(() => {
    return COLLEGE_CONFIG.semesters.map((num) => {
      const match = semHistory.find((r) => r.semesters?.semester_number === num)
      return {
        semester: `Sem ${num}`,
        sgpa: match?.sgpa ?? null,
        cgpa: match?.cgpa ?? null,
      }
    })
  }, [semHistory])

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading student profile...
      </div>
    )
  }

  if (error || !student) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <Alert variant="destructive">{error || 'Student record not available.'}</Alert>
      </div>
    )
  }

  const latestSem = semHistory[semHistory.length - 1]
  const latestPred = predictions[0] ?? null
  const totalBacklogs = semHistory.reduce((acc, r) => acc + (r.backlog_count ?? 0), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-foreground">
                {student.full_name}
              </h1>
              <Badge variant={student.academic_status === 'active' ? 'success' : 'secondary'}>
                {student.academic_status}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground font-mono">{student.usn}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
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
          {dataMode === 'demo' && <Badge variant="warning">DEMO DATA</Badge>}
        </div>
      </div>

      {/* Basic Details */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Class & Section</CardDescription>
            <CardTitle className="text-base flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-primary" />
              Sem {student.current_semester} · Section {student.sections?.name ?? '—'}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Batch {student.academic_batch} · Admitted {student.admission_year}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Latest SGPA / CGPA</CardDescription>
            <CardTitle className="text-base">
              {latestSem?.sgpa != null ? latestSem.sgpa : 'Not available'} /{' '}
              {latestSem?.cgpa != null ? latestSem.cgpa : 'Not available'}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {student.email || 'No email recorded'}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Attendance</CardDescription>
            <CardTitle className="text-base">
              {latestSem?.avg_attendance != null ? `${latestSem.avg_attendance}%` : 'Not available'}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Academic Year: {student.academic_years?.year_label ?? 'Not available'}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Backlog History</CardDescription>
            <CardTitle className="text-base">
              {semHistory.length > 0 ? `${totalBacklogs} Backlog(s)` : 'Not available'}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Department: {student.departments?.name ?? 'CSE'}
          </CardContent>
        </Card>
      </div>

      {/* Analytics & Risk Prediction Section */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Semester-wise SGPA & CGPA Trend</CardTitle>
            <CardDescription>
              Missing semesters remain unplotted rather than zero.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {semHistory.length === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                No academic data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="semester" fontSize={12} />
                  <YAxis domain={[0, 10]} fontSize={12} />
                  <Tooltip />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="sgpa"
                    name="SGPA"
                    stroke="#1e3a8a"
                    strokeWidth={2}
                    connectNulls={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="cgpa"
                    name="CGPA"
                    stroke="#10b981"
                    strokeWidth={2}
                    connectNulls={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Performance Category & Risk Assessment</CardTitle>
            <CardDescription>
              Latest rule-based assessment and faculty interventions.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {!latestPred ? (
              <p className="text-sm text-muted-foreground">
                Insufficient Academic Data — no risk prediction recorded yet.
              </p>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">{latestPred.performance_category}</Badge>
                  <Badge
                    variant={
                      latestPred.risk_level === 'High Risk'
                        ? 'destructive'
                        : latestPred.risk_level === 'Medium Risk'
                          ? 'warning'
                          : 'success'
                    }
                  >
                    {latestPred.risk_level} ({latestPred.risk_score}/100)
                  </Badge>
                </div>
                <ul className="text-xs list-disc pl-4 space-y-0.5 text-foreground">
                  {(latestPred.reasons ?? []).map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
                {latestPred.recommended_intervention && (
                  <p className="text-xs text-muted-foreground">
                    <strong>Recommended:</strong> {latestPred.recommended_intervention}
                  </p>
                )}
              </div>
            )}

            {interventions.length > 0 && (
              <div className="pt-3 border-t border-border space-y-1.5">
                <p className="text-xs font-semibold">Faculty Interventions ({interventions.length})</p>
                {interventions.slice(0, 3).map((iv) => (
                  <div key={iv.id} className="text-xs flex justify-between gap-2">
                    <span className="truncate">
                      {iv.intervention_type}: {iv.action_taken}
                    </span>
                    <Badge variant="outline">{iv.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Semester-wise History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Semester-wise Academic History (Semesters 1–8)</CardTitle>
          <CardDescription>
            Shows recorded semester summaries. Unentered semesters display &ldquo;Not available&rdquo;.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {semHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">
              Not available — no semester academic records have been entered yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="py-2.5 px-3">Semester</th>
                    <th className="py-2.5 px-3">Academic Year</th>
                    <th className="py-2.5 px-3">Avg Attendance</th>
                    <th className="py-2.5 px-3">SGPA</th>
                    <th className="py-2.5 px-3">CGPA</th>
                    <th className="py-2.5 px-3">Backlogs</th>
                    <th className="py-2.5 px-3">Approval</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {semHistory.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2.5 px-3 font-medium">
                        {row.semesters?.label ?? '—'}
                      </td>
                      <td className="py-2.5 px-3">{row.academic_years?.year_label ?? '—'}</td>
                      <td className="py-2.5 px-3">
                        {row.avg_attendance != null ? `${row.avg_attendance}%` : 'Not available'}
                      </td>
                      <td className="py-2.5 px-3">
                        {row.sgpa != null ? row.sgpa : 'Not available'}
                      </td>
                      <td className="py-2.5 px-3">
                        {row.cgpa != null ? row.cgpa : 'Not available'}
                      </td>
                      <td className="py-2.5 px-3">{row.backlog_count}</td>
                      <td className="py-2.5 px-3">
                        <Badge variant={row.is_approved ? 'success' : 'warning'}>
                          {row.is_approved ? 'Approved' : 'Pending'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Intervention History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Intervention History</CardTitle>
          <CardDescription>
            Recorded faculty support, follow-up dates, and outcomes. Academic progress shown
            alongside interventions is observational only.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {interventions.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">
              No intervention records found for this student.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3">Type</th>
                    <th className="py-2.5 px-3">Faculty</th>
                    <th className="py-2.5 px-3">Reason & Action</th>
                    <th className="py-2.5 px-3">Follow-up</th>
                    <th className="py-2.5 px-3">Outcome / Remarks</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {interventions.map((iv) => (
                    <tr key={iv.id}>
                      <td className="py-2.5 px-3 text-xs whitespace-nowrap">
                        {iv.intervention_date ?? '—'}
                      </td>
                      <td className="py-2.5 px-3 text-xs font-medium">{iv.intervention_type}</td>
                      <td className="py-2.5 px-3 text-xs">{iv.faculty?.full_name ?? '—'}</td>
                      <td className="py-2.5 px-3 text-xs">
                        <div>{iv.reason}</div>
                        <div className="text-muted-foreground">{iv.action_taken}</div>
                      </td>
                      <td className="py-2.5 px-3 text-xs">{iv.follow_up_date ?? '—'}</td>
                      <td className="py-2.5 px-3 text-xs text-muted-foreground">
                        {iv.outcome || iv.remarks || '—'}
                      </td>
                      <td className="py-2.5 px-3">
                        <Badge variant={iv.status === 'Completed' ? 'success' : 'outline'}>
                          {iv.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Subject-wise Records */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Subject-wise Academic & Attendance Records</CardTitle>
        </CardHeader>
        <CardContent>
          {subjectHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">
              Not available — no subject-wise marks or attendance have been entered yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="py-2.5 px-3">Sem</th>
                    <th className="py-2.5 px-3">Subject</th>
                    <th className="py-2.5 px-3">Attendance</th>
                    <th className="py-2.5 px-3">Internal</th>
                    <th className="py-2.5 px-3">Assignment</th>
                    <th className="py-2.5 px-3">External</th>
                    <th className="py-2.5 px-3">Total</th>
                    <th className="py-2.5 px-3">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {subjectHistory.map((sub) => (
                    <tr key={sub.id}>
                      <td className="py-2.5 px-3">Sem {sub.semesters?.semester_number ?? '—'}</td>
                      <td className="py-2.5 px-3">
                        <span className="font-mono text-xs mr-1.5">
                          {sub.subjects?.subject_code}
                        </span>
                        {sub.subjects?.subject_name}
                      </td>
                      <td className="py-2.5 px-3">
                        {sub.attendance_percentage != null
                          ? `${sub.attendance_percentage}%`
                          : 'Not available'}
                      </td>
                      <td className="py-2.5 px-3">{sub.internal_marks ?? 'Not available'}</td>
                      <td className="py-2.5 px-3">{sub.assignment_marks ?? 'Not available'}</td>
                      <td className="py-2.5 px-3">{sub.external_marks ?? 'Not available'}</td>
                      <td className="py-2.5 px-3 font-medium">
                        {sub.total_marks ?? 'Not available'}
                      </td>
                      <td className="py-2.5 px-3 capitalize">
                        {sub.result_status ?? 'Not available'}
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
