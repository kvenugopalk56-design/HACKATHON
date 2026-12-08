import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BookOpen,
  CheckSquare,
  GraduationCap,
  HeartHandshake,
  Loader2,
  ScrollText,
  UserCheck,
  Users,
} from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { COLLEGE_CONFIG } from '@/config/college'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'

interface HodStats {
  totalStudents: number
  totalFaculty: number
  activeAssignments: number
  pendingSubmissions: number
  highRiskStudents: number
  openInterventions: number
  totalSubjects: number
}

export function HodDashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState<HodStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    const loadHodOverview = async () => {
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
        const [
          studentsRes,
          facultyRes,
          assignmentsRes,
          submissionsRes,
          riskRes,
          interventionsRes,
          subjectsRes,
        ] = await Promise.all([
          supabase
            .from('students')
            .select('*', { count: 'exact', head: true })
            .eq('is_demo', false),
          supabase.from('faculty').select('*', { count: 'exact', head: true }),
          supabase
            .from('faculty_assignments')
            .select('*', { count: 'exact', head: true })
            .eq('status', 'active'),
          supabase
            .from('academic_submissions')
            .select('*', { count: 'exact', head: true })
            .eq('status', 'submitted')
            .eq('is_demo', false),
          supabase
            .from('performance_predictions')
            .select('*', { count: 'exact', head: true })
            .eq('risk_level', 'High Risk')
            .eq('is_demo', false),
          supabase
            .from('faculty_interventions')
            .select('*', { count: 'exact', head: true })
            .in('status', ['Pending', 'In Progress'])
            .eq('is_demo', false),
          supabase.from('subjects').select('*', { count: 'exact', head: true }),
        ])

        if (!mounted) return

        setStats({
          totalStudents: studentsRes.count ?? 0,
          totalFaculty: facultyRes.count ?? 0,
          activeAssignments: assignmentsRes.count ?? 0,
          pendingSubmissions: submissionsRes.count ?? 0,
          highRiskStudents: riskRes.count ?? 0,
          openInterventions: interventionsRes.count ?? 0,
          totalSubjects: subjectsRes.count ?? 0,
        })
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to load HOD dashboard data.')
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void loadHodOverview()
    return () => {
      mounted = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">HOD Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Welcome, {user?.fullName}. Full department overview for {COLLEGE_CONFIG.collegeShortName}{' '}
            · {COLLEGE_CONFIG.department}.
          </p>
        </div>
        <Badge variant="default" className="self-start sm:self-auto">
          HOD · Full Department Control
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
          Loading department metrics from Supabase...
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Total Students (Real)</CardDescription>
                <GraduationCap className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats?.totalStudents ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">Sections A, B, C</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Department Faculty</CardDescription>
                <Users className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats?.totalFaculty ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats?.activeAssignments ?? 0} active assignments
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Pending Submissions</CardDescription>
                <CheckSquare className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats?.pendingSubmissions ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">Awaiting HOD approval</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>High-Risk & Interventions</CardDescription>
                <AlertTriangle className="h-4 w-4 text-destructive" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats?.highRiskStudents ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats?.openInterventions ?? 0} active interventions
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">HOD Quick Actions</CardTitle>
              <CardDescription>
                Authorized department-wide controls enforced by Supabase RLS.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Link to="/faculty-management">
                <Button variant="outline" className="w-full justify-start">
                  <Users className="h-4 w-4" />
                  Manage Faculty
                </Button>
              </Link>
              <Link to="/faculty-assignments">
                <Button variant="outline" className="w-full justify-start">
                  <UserCheck className="h-4 w-4" />
                  Assign Subjects
                </Button>
              </Link>
              <Link to="/submission-review">
                <Button variant="outline" className="w-full justify-start">
                  <CheckSquare className="h-4 w-4" />
                  Review Submissions
                </Button>
              </Link>
              <Link to="/audit-logs">
                <Button variant="outline" className="w-full justify-start">
                  <ScrollText className="h-4 w-4" />
                  View Audit Logs
                </Button>
              </Link>
              <Link to="/students">
                <Button variant="outline" className="w-full justify-start">
                  <GraduationCap className="h-4 w-4" />
                  Student Directory
                </Button>
              </Link>
              <Link to="/subjects">
                <Button variant="outline" className="w-full justify-start">
                  <BookOpen className="h-4 w-4" />
                  Subjects ({stats?.totalSubjects ?? 0})
                </Button>
              </Link>
              <Link to="/interventions">
                <Button variant="outline" className="w-full justify-start">
                  <HeartHandshake className="h-4 w-4" />
                  Interventions
                </Button>
              </Link>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
