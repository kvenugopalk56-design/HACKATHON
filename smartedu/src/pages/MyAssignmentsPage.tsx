import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, BookOpen, ClipboardEdit, Loader2 } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase } from '@/lib/supabase'
import type { FacultyAssignmentRow } from '@/types/academic'

export function MyAssignmentsPage() {
  const [assignments, setAssignments] = useState<FacultyAssignmentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    const loadMine = async () => {
      if (!supabase) {
        if (mounted) {
          setError('Supabase is not configured.')
          setLoading(false)
        }
        return
      }
      setLoading(true)
      const { data, error: fetchErr } = await supabase
        .from('faculty_assignments')
        .select(
          '*, subjects(subject_code, subject_name), semesters(semester_number, label), sections(name), academic_years(year_label)',
        )
        .order('created_at', { ascending: false })

      if (!mounted) return
      if (fetchErr) setError(fetchErr.message)
      setAssignments((data as FacultyAssignmentRow[] | null) ?? [])
      setLoading(false)
    }

    void loadMine()
    return () => {
      mounted = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">My Assignments</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Teaching responsibilities assigned to you (enforced by Supabase RLS).
          </p>
        </div>
        <Link to="/academic-entry">
          <Button size="sm">
            <ClipboardEdit className="h-4 w-4" />
            Enter Marks & Attendance
          </Button>
        </Link>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Assigned Subjects ({assignments.length})</CardTitle>
          <CardDescription>
            You can only view your own assigned subjects, semesters, and sections.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading your assignments...
            </div>
          ) : assignments.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              You have no teaching assignments yet. Contact the HOD if you expect an assignment.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="py-3 px-3">Subject Code</th>
                    <th className="py-3 px-3">Subject Name</th>
                    <th className="py-3 px-3">Semester</th>
                    <th className="py-3 px-3">Section</th>
                    <th className="py-3 px-3">Academic Year</th>
                    <th className="py-3 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {assignments.map((a) => (
                    <tr key={a.id} className="hover:bg-secondary/40">
                      <td className="py-3 px-3 font-mono font-medium">
                        {a.subjects?.subject_code ?? '—'}
                      </td>
                      <td className="py-3 px-3 font-medium flex items-center gap-2">
                        <BookOpen className="h-4 w-4 text-primary shrink-0" />
                        {a.subjects?.subject_name ?? '—'}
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
