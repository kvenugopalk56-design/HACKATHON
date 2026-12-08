import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BookOpen,
  CalendarDays,
  Database,
  FileSpreadsheet,
  GraduationCap,
  Loader2,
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

interface AdminStats {
  totalStudents: number
  totalFaculty: number
  totalSubjects: number
  activeSections: number
}

export function AdminDashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    const loadAdminOverview = async () => {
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
        const [studentsRes, facultyRes, subjectsRes, sectionsRes] = await Promise.all([
          supabase
            .from('students')
            .select('*', { count: 'exact', head: true })
            .eq('is_demo', false),
          supabase.from('faculty').select('*', { count: 'exact', head: true }),
          supabase.from('subjects').select('*', { count: 'exact', head: true }),
          supabase
            .from('sections')
            .select('*', { count: 'exact', head: true })
            .eq('is_active', true),
        ])

        if (!mounted) return

        setStats({
          totalStudents: studentsRes.count ?? 0,
          totalFaculty: facultyRes.count ?? 0,
          totalSubjects: subjectsRes.count ?? 0,
          activeSections: sectionsRes.count ?? 0,
        })
      } catch (err) {
        if (mounted) {
          setError(err instanceof Error ? err.message : 'Failed to load Admin dashboard data.')
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void loadAdminOverview()
    return () => {
      mounted = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Admin Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Welcome, {user?.fullName}. Academic administration for {COLLEGE_CONFIG.collegeShortName}{' '}
            · {COLLEGE_CONFIG.department}.
          </p>
        </div>
        <Badge variant="secondary" className="self-start sm:self-auto">
          ADMIN · Authorized Operations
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
          Loading administrative records from Supabase...
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Registered Students</CardDescription>
                <GraduationCap className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats?.totalStudents ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">Real academic records</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Faculty Accounts</CardDescription>
                <Users className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats?.totalFaculty ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">Department faculty</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Configured Subjects</CardDescription>
                <BookOpen className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats?.totalSubjects ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">{COLLEGE_CONFIG.scheme}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardDescription>Active Sections</CardDescription>
                <CalendarDays className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <p className="text-2xl font-bold">{stats?.activeSections ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Academic Year {COLLEGE_CONFIG.academicYear}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Administrative Operations</CardTitle>
              <CardDescription>
                HOD-only controls (academic approvals, audit logs, role escalation) remain locked by
                RLS.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Link to="/students">
                <Button variant="outline" className="w-full justify-start">
                  <GraduationCap className="h-4 w-4" />
                  Manage Students
                </Button>
              </Link>
              <Link to="/faculty-management">
                <Button variant="outline" className="w-full justify-start">
                  <Users className="h-4 w-4" />
                  Manage Faculty
                </Button>
              </Link>
              <Link to="/faculty-assignments">
                <Button variant="outline" className="w-full justify-start">
                  <UserCheck className="h-4 w-4" />
                  Faculty Assignments
                </Button>
              </Link>
              <Link to="/subjects">
                <Button variant="outline" className="w-full justify-start">
                  <BookOpen className="h-4 w-4" />
                  Manage Subjects
                </Button>
              </Link>
              <Link to="/reports">
                <Button variant="outline" className="w-full justify-start">
                  <FileSpreadsheet className="h-4 w-4" />
                  Permitted Reports
                </Button>
              </Link>
              <Link to="/demo-data">
                <Button variant="outline" className="w-full justify-start">
                  <Database className="h-4 w-4" />
                  Demo Data Manager
                </Button>
              </Link>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
