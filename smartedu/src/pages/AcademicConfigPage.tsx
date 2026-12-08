import React, { useCallback, useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Plus, Power } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import type {
  AcademicYearRow,
  AdmissionBatchRow,
  DepartmentRow,
  SectionRow,
  SemesterRow,
} from '@/types/academic'

export function AcademicConfigPage() {
  const { user } = useAuth()
  const isHod = user?.role === 'hod'

  const [department, setDepartment] = useState<DepartmentRow | null>(null)
  const [years, setYears] = useState<AcademicYearRow[]>([])
  const [semesters, setSemesters] = useState<SemesterRow[]>([])
  const [sections, setSections] = useState<SectionRow[]>([])
  const [batches, setBatches] = useState<AdmissionBatchRow[]>([])

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [newYear, setNewYear] = useState('')
  const [newSection, setNewSection] = useState('')
  const [newBatch, setNewBatch] = useState('')
  const [newBatchYear, setNewBatchYear] = useState('2024')
  const [usnPattern, setUsnPattern] = useState('')

  const loadData = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    const [deptRes, yrRes, semRes, secRes, batchRes] = await Promise.all([
      supabase.from('departments').select('*').eq('code', 'CSE').maybeSingle(),
      supabase.from('academic_years').select('*').order('year_label', { ascending: false }),
      supabase.from('semesters').select('*').order('semester_number'),
      supabase.from('sections').select('*').order('name'),
      supabase.from('admission_batches').select('*').order('admission_year', { ascending: false }),
    ])

    const dept = (deptRes.data as DepartmentRow | null) ?? null
    setDepartment(dept)
    setUsnPattern(dept?.usn_pattern ?? '')
    setYears((yrRes.data as AcademicYearRow[] | null) ?? [])
    setSemesters((semRes.data as SemesterRow[] | null) ?? [])
    setSections((secRes.data as SectionRow[] | null) ?? [])
    setBatches((batchRes.data as AdmissionBatchRow[] | null) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleAddYear = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !department || !newYear.trim()) return
    setError(null)
    const { error: err } = await supabase.from('academic_years').insert({
      department_id: department.id,
      year_label: newYear.trim(),
      is_active: true,
    })
    if (err) {
      setError(err.message)
      return
    }
    setNewYear('')
    setSuccess('Academic year added.')
    await loadData()
  }

  const handleAddSection = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !department || !newSection.trim()) return
    setError(null)
    const { error: err } = await supabase.from('sections').insert({
      department_id: department.id,
      name: newSection.trim().toUpperCase(),
      is_active: true,
    })
    if (err) {
      setError(err.message)
      return
    }
    setNewSection('')
    setSuccess('Section added.')
    await loadData()
  }

  const handleAddBatch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !department || !newBatch.trim()) return
    setError(null)
    const { error: err } = await supabase.from('admission_batches').insert({
      department_id: department.id,
      batch_label: newBatch.trim(),
      admission_year: Number(newBatchYear) || 2024,
      is_active: true,
    })
    if (err) {
      setError(err.message)
      return
    }
    setNewBatch('')
    setSuccess('Admission batch added.')
    await loadData()
  }

  const toggleActive = async (
    table: 'academic_years' | 'semesters' | 'sections' | 'admission_batches',
    id: string,
    current: boolean,
  ) => {
    if (!supabase) return
    const { error: err } = await supabase.from(table).update({ is_active: !current }).eq('id', id)
    if (err) {
      setError(err.message)
      return
    }
    await loadData()
  }

  const handleSaveUsnPattern = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !department || !isHod) return
    setError(null)
    const { error: err } = await supabase
      .from('departments')
      .update({ usn_pattern: usnPattern.trim() })
      .eq('id', department.id)

    if (err) {
      setError(err.message)
      return
    }
    setSuccess('Department USN format regex updated.')
    await loadData()
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading academic configuration...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Academic Configuration
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configure semesters (1–8), sections (A, B, C), academic years, admission batches, and USN
          format.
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

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Academic Years */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Academic Years</CardTitle>
            <CardDescription>Manage active academic years (e.g., 2025–26).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAddYear} className="flex gap-2">
              <Input
                placeholder="e.g., 2026–27"
                value={newYear}
                onChange={(e) => setNewYear(e.target.value)}
              />
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </form>
            <div className="divide-y divide-border">
              {years.map((y) => (
                <div key={y.id} className="py-2.5 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{y.year_label}</span>
                    {y.is_current && <Badge variant="default">Current</Badge>}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleActive('academic_years', y.id, y.is_active)}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {y.is_active ? 'Active' : 'Inactive'}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Sections */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sections</CardTitle>
            <CardDescription>Configure department sections (A, B, C, etc.).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAddSection} className="flex gap-2">
              <Input
                placeholder="Section name (e.g., D)"
                value={newSection}
                onChange={(e) => setNewSection(e.target.value)}
              />
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </form>
            <div className="divide-y divide-border">
              {sections.map((s) => (
                <div key={s.id} className="py-2.5 flex items-center justify-between text-sm">
                  <span className="font-medium">Section {s.name}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleActive('sections', s.id, s.is_active)}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {s.is_active ? 'Active' : 'Inactive'}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Semesters 1-8 */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Semesters (1 to 8)</CardTitle>
            <CardDescription>Enable or disable semesters for academic operations.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-2">
            {semesters.map((sem) => (
              <div
                key={sem.id}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-sm"
              >
                <span className="font-medium">{sem.label}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggleActive('semesters', sem.id, sem.is_active)}
                >
                  <Badge variant={sem.is_active ? 'success' : 'secondary'}>
                    {sem.is_active ? 'Active' : 'Off'}
                  </Badge>
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Admission Batches */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Admission Batches</CardTitle>
            <CardDescription>Configure student admission batches (e.g., 2023–24).</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleAddBatch} className="grid grid-cols-3 gap-2">
              <Input
                placeholder="Batch (2024–25)"
                value={newBatch}
                onChange={(e) => setNewBatch(e.target.value)}
              />
              <Input
                type="number"
                placeholder="Year (2024)"
                value={newBatchYear}
                onChange={(e) => setNewBatchYear(e.target.value)}
              />
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </form>
            <div className="divide-y divide-border">
              {batches.map((b) => (
                <div key={b.id} className="py-2.5 flex items-center justify-between text-sm">
                  <span className="font-medium">
                    {b.batch_label} (Admitted {b.admission_year})
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleActive('admission_batches', b.id, b.is_active)}
                  >
                    <Power className="h-3.5 w-3.5" />
                    {b.is_active ? 'Active' : 'Inactive'}
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* HOD-only USN Format Setting */}
      {isHod && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Department USN Format (HOD Only)</CardTitle>
            <CardDescription>
              Regular expression used to validate student USNs during entry and import.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveUsnPattern} className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="usn-regex" className="sr-only">
                  USN Regex Pattern
                </Label>
                <Input
                  id="usn-regex"
                  className="font-mono text-xs"
                  value={usnPattern}
                  onChange={(e) => setUsnPattern(e.target.value)}
                />
              </div>
              <Button type="submit">Save USN Pattern</Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
