import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BookOpen,
  ClipboardEdit,
  HeartHandshake,
  Loader2,
  UserCheck,
} from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'

interface AssignmentSummary {
  id: string
  status: string
  subjectName: string
  subjectCode: string
  semesterLabel: string
  sectionName: string
  academicYearLabel: string
}

export function FacultyDashboardPage() {
  const { user } = useAuth()
  const [assignments, setAssignments] = useState<AssignmentSummary[]>([])
  const [pendingSubmissions, setPendingSubmissions] = useState(0)
  const [openInterventions, setOpenInterventions] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    const loadFacultyOverview = async () => {
      if (!supabase) {
        if (mounted) {
          setError('Supabase is not configured.')
          setLoading(false)
        }
        return
      }

      setLoading(true)
      setError(null)

      try {
        const [assignRes, subRes, intRes] = await Promise.all([
          supabase
            .from('faculty_assignments')
            .select(
              'id, status, subjects(subject_name, subject_code), semesters(label), sections(name), academic_years(year_label)',
            )
            .eq('status', 'active'),
          supabase
            .from('academic_submissions')
            .select('*', { count: 'exact', head: true })
            .in('status', ['draft', 'rejected'])
            .eq('is_demo', false),
          supabase
            .from('faculty_interventions')
            .select('*', { count: 'exact', head: true })
            .in('status', ['Pending', 'In Progress'])
            .eq('is_demo', false),
        ])

        if (!mounted) return

        const mapped: AssignmentSummary[] = (assignRes.data ?? []).map((row: Record<string, unknown>) => {
          const subj = row.subjects as { subject_name?: string; subject_code?: string } | null
          const sem = row.semesters as { label?: string } | null
          const sec = row.sections as { name?: string } | null
          const yr = row.academic_years as { year_label?: string } | null

          return {
            id: String(row.id),
            status: String(row.status),
            subjectName: subj?.subject_name ?? 'Subject',
            subjectCode: subj?.subject_code ?? '—',
            semesterLabel: sem?.label ?? '—',
            sectionName: sec?.name ?? '—',
            academicYearLabel: yr?.year_label ?? '—',
          }
        })

        setAssignments(mapped)
        setPendingSubmissions(subRes.count ?? 0)
        setOpenInterventions(intRes.count ?? 0)
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to load faculty dashboard.')
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void loadFacultyOverview()
    return () => {
      mounted = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Faculty Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Welcome, {user?.fullName}. Showing only your RLS-scoped assigned subjects and sections.
          </p>
        </div>
        <Badge variant="outline" className="self-start sm:self-auto">
          FACULTY · Assigned Scope Only
        </Badge>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </Alert>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading your assigned classes from Supabase...
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Assigned Classes</CardDescription>
                <UserCheck className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{assignments.length}</p>
                <p className="text-xs text-muted-foreground mt-1">Active subject assignments</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Pending Submissions</CardDescription>
                <ClipboardEdit className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{pendingSubmissions}</p>
                <p className="text-xs text-muted-foreground mt-1">Draft or needs correction</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Active Interventions</CardDescription>
                <HeartHandshake className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{openInterventions}</p>
                <p className="text-xs text-muted-foreground mt-1">Pending / In Progress</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">My Assigned Subjects & Sections</CardTitle>
                <CardDescription>
                  Enforced by PostgreSQL RLS — you can only view and enter marks for these classes.
                </CardDescription>
              </div>
              <Link to="/academic-entry">
                <Button size="sm">
                  <ClipboardEdit className="h-4 w-4" />
                  Enter Marks & Attendance
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {assignments.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  No teaching assignments found yet. When the HOD assigns you to a subject,
                  semester, and section, it will appear here.
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {assignments.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-border bg-background p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline">{item.subjectCode}</Badge>
                        <Badge variant="success">{item.status}</Badge>
                      </div>
                      <p className="font-semibold text-sm text-foreground flex items-center gap-1.5">
                        <BookOpen className="h-4 w-4 text-primary shrink-0" />
                        <span className="truncate">{item.subjectName}</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.semesterLabel} · Section {item.sectionName} · {item.academicYearLabel}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
