import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, BookOpen, Info, Loader2, Search, Settings } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { COLLEGE_CONFIG } from '@/config/college'
import { useAuth } from '@/context/AuthContext'
import type { GradingConfiguration } from '@/lib/academicCalc'
import { supabase } from '@/lib/supabase'

type RecordsTab = 'subjects' | 'sgpa' | 'backlogs'

export function AcademicRecordsPage() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState<RecordsTab>('subjects')
  const [subjectRecords, setSubjectRecords] = useState<Record<string, unknown>[]>([])
  const [semesterRecords, setSemesterRecords] = useState<Record<string, unknown>[]>([])
  const [gradingConfig, setGradingConfig] = useState<GradingConfiguration | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [filterSem, setFilterSem] = useState('all')

  const loadData = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    const [subRes, semRes, gradeRes] = await Promise.all([
      supabase
        .from('student_subject_records')
        .select(
          '*, students(usn, full_name), subjects(subject_code, subject_name), semesters(semester_number, label), sections(name)',
        )
        .eq('is_demo', false)
        .order('created_at', { ascending: false })
        .limit(250),
      supabase
        .from('student_academic_records')
        .select(
          '*, students(usn, full_name), semesters(semester_number, label), sections(name), academic_years(year_label)',
        )
        .eq('is_demo', false)
        .order('created_at', { ascending: false })
        .limit(250),
      supabase.from('grading_configurations').select('*').maybeSingle(),
    ])

    if (subRes.error) setError(subRes.error.message)
    setSubjectRecords((subRes.data as Record<string, unknown>[] | null) ?? [])
    setSemesterRecords((semRes.data as Record<string, unknown>[] | null) ?? [])
    setGradingConfig((gradeRes.data as GradingConfiguration | null) ?? null)
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const filteredSubjectRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return subjectRecords.filter((r) => {
      const stu = r.students as { usn?: string; full_name?: string } | null
      const sem = r.semesters as { semester_number?: number } | null
      if (
        q &&
        !String(stu?.usn ?? '').toLowerCase().includes(q) &&
        !String(stu?.full_name ?? '').toLowerCase().includes(q)
      ) {
        return false
      }
      if (filterSem !== 'all' && String(sem?.semester_number ?? '') !== filterSem) {
        return false
      }
      if (activeTab === 'backlogs' && !r.is_backlog) {
        return false
      }
      return true
    })
  }, [subjectRecords, searchQuery, filterSem, activeTab])

  const filteredSemesterRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return semesterRecords.filter((r) => {
      const stu = r.students as { usn?: string; full_name?: string } | null
      const sem = r.semesters as { semester_number?: number } | null
      if (
        q &&
        !String(stu?.usn ?? '').toLowerCase().includes(q) &&
        !String(stu?.full_name ?? '').toLowerCase().includes(q)
      ) {
        return false
      }
      if (filterSem !== 'all' && String(sem?.semester_number ?? '') !== filterSem) {
        return false
      }
      return true
    })
  }, [semesterRecords, searchQuery, filterSem])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Academic Records, SGPA/CGPA & Backlogs
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            View subject-wise marks, semester SGPA/CGPA calculations, and student backlog history.
          </p>
        </div>

        {user?.role === 'hod' && (
          <Link to="/grading-config">
            <Button variant="outline" size="sm">
              <Settings className="h-4 w-4" />
              Grading Configuration
            </Button>
          </Link>
        )}
      </div>

      {(!gradingConfig || !gradingConfig.is_verified) && (
        <Alert variant="info">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-semibold">
              SGPA calculation pending — grading rules are not configured.
            </p>
            <p className="mt-0.5 opacity-90">
              HOD must verify grade boundaries and pass criteria in Grading Configuration before
              official SGPA, CGPA, and Backlog statuses are computed.
            </p>
          </div>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </Alert>
      )}

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant={activeTab === 'subjects' ? 'default' : 'outline'}
            onClick={() => setActiveTab('subjects')}
          >
            Subject Records
          </Button>
          <Button
            size="sm"
            variant={activeTab === 'sgpa' ? 'default' : 'outline'}
            onClick={() => setActiveTab('sgpa')}
          >
            SGPA & CGPA Details
          </Button>
          <Button
            size="sm"
            variant={activeTab === 'backlogs' ? 'default' : 'outline'}
            onClick={() => setActiveTab('backlogs')}
          >
            Backlog Management
          </Button>
        </div>

        <div className="flex gap-2">
          <div className="relative">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
            <Input
              placeholder="Search USN or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-56"
            />
          </div>
          <select
            value={filterSem}
            onChange={(e) => setFilterSem(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
          >
            <option value="all">All Sems</option>
            {COLLEGE_CONFIG.semesters.map((s) => (
              <option key={s} value={String(s)}>
                Sem {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-primary" />
            {activeTab === 'sgpa'
              ? 'Semester SGPA & Cumulative CGPA'
              : activeTab === 'backlogs'
                ? 'Backlog Records'
                : 'Subject-wise Academic Records'}
          </CardTitle>
          <CardDescription>
            Missing academic information displays as &ldquo;Not Available&rdquo;, never zero.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading records...
            </div>
          ) : activeTab === 'sgpa' ? (
            filteredSemesterRecords.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                No semester summary records available yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                      <th className="py-2.5 px-3">USN</th>
                      <th className="py-2.5 px-3">Student</th>
                      <th className="py-2.5 px-3">Semester</th>
                      <th className="py-2.5 px-3">Avg Att</th>
                      <th className="py-2.5 px-3">SGPA</th>
                      <th className="py-2.5 px-3">CGPA</th>
                      <th className="py-2.5 px-3">Backlogs</th>
                      <th className="py-2.5 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredSemesterRecords.map((r) => {
                      const stu = r.students as { usn?: string; full_name?: string } | null
                      const sem = r.semesters as { label?: string } | null
                      return (
                        <tr key={String(r.id)}>
                          <td className="py-2.5 px-3 font-mono text-xs">{stu?.usn ?? '—'}</td>
                          <td className="py-2.5 px-3">{stu?.full_name ?? '—'}</td>
                          <td className="py-2.5 px-3">{sem?.label ?? '—'}</td>
                          <td className="py-2.5 px-3">
                            {r.avg_attendance != null ? `${r.avg_attendance}%` : 'Not Available'}
                          </td>
                          <td className="py-2.5 px-3 font-medium">
                            {r.sgpa != null ? String(r.sgpa) : 'Pending'}
                          </td>
                          <td className="py-2.5 px-3 font-medium">
                            {r.cgpa != null ? String(r.cgpa) : 'CGPA Not Available'}
                          </td>
                          <td className="py-2.5 px-3">{String(r.backlog_count ?? 0)}</td>
                          <td className="py-2.5 px-3">
                            <Badge variant={r.is_approved ? 'success' : 'warning'}>
                              {r.is_approved ? 'Approved' : 'Pending'}
                            </Badge>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : filteredSubjectRecords.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              {activeTab === 'backlogs'
                ? 'No backlog records found.'
                : 'No subject-wise academic records available yet.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="py-2.5 px-3">USN</th>
                    <th className="py-2.5 px-3">Subject</th>
                    <th className="py-2.5 px-3">Sem / Sec</th>
                    <th className="py-2.5 px-3">Att %</th>
                    <th className="py-2.5 px-3">Int / Assgn / Ext</th>
                    <th className="py-2.5 px-3">Total</th>
                    <th className="py-2.5 px-3">Result</th>
                    <th className="py-2.5 px-3">Backlog</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredSubjectRecords.map((r) => {
                    const stu = r.students as { usn?: string } | null
                    const sub = r.subjects as { subject_code?: string; subject_name?: string } | null
                    const sem = r.semesters as { semester_number?: number } | null
                    const sec = r.sections as { name?: string } | null
                    return (
                      <tr key={String(r.id)}>
                        <td className="py-2.5 px-3 font-mono text-xs">{stu?.usn ?? '—'}</td>
                        <td className="py-2.5 px-3 text-xs">
                          <span className="font-mono mr-1">{sub?.subject_code}</span>
                          {sub?.subject_name}
                        </td>
                        <td className="py-2.5 px-3 text-xs">
                          Sem {sem?.semester_number ?? '—'} · Sec {sec?.name ?? '—'}
                        </td>
                        <td className="py-2.5 px-3 text-xs">
                          {r.attendance_percentage != null
                            ? `${r.attendance_percentage}%`
                            : 'Not Available'}
                        </td>
                        <td className="py-2.5 px-3 text-xs">
                          {r.internal_marks != null ? String(r.internal_marks) : '—'} /{' '}
                          {r.assignment_marks != null ? String(r.assignment_marks) : '—'} /{' '}
                          {r.external_marks != null ? String(r.external_marks) : '—'}
                        </td>
                        <td className="py-2.5 px-3 font-semibold">
                          {r.total_marks != null ? String(r.total_marks) : 'Not Available'}
                        </td>
                        <td className="py-2.5 px-3 capitalize text-xs">
                          {String(r.result_status ?? 'pending')}
                        </td>
                        <td className="py-2.5 px-3">
                          {r.is_backlog ? (
                            <Badge variant="destructive">
                              Backlog (Attempt {String(r.attempt_number ?? 1)})
                            </Badge>
                          ) : (
                            <Badge variant="outline">None</Badge>
                          )}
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
    </div>
  )
}
