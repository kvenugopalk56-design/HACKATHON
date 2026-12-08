import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as XLSX from 'xlsx'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Edit2,
  Eye,
  FileSpreadsheet,
  Loader2,
  Plus,
  Search,
  Upload,
  UserX,
  UserCheck,
  X,
} from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { COLLEGE_CONFIG } from '@/config/college'
import { useAuth } from '@/context/AuthContext'
import { recordAuditLog } from '@/lib/audit'
import { supabase } from '@/lib/supabase'
import type {
  AcademicYearRow,
  DepartmentRow,
  SectionRow,
  StudentRow,
} from '@/types/academic'

const PAGE_SIZE = 15

interface StudentFormState {
  usn: string
  full_name: string
  admission_year: string
  academic_batch: string
  current_semester: string
  section_id: string
  academic_year_id: string
  email: string
  academic_status: 'active' | 'inactive' | 'graduated' | 'dropped'
}

export function StudentManagementPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const [students, setStudents] = useState<StudentRow[]>([])
  const [department, setDepartment] = useState<DepartmentRow | null>(null)
  const [sections, setSections] = useState<SectionRow[]>([])
  const [academicYears, setAcademicYears] = useState<AcademicYearRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  // Search & filters
  const [searchQuery, setSearchQuery] = useState('')
  const [filterSemester, setFilterSemester] = useState<string>('all')
  const [filterSection, setFilterSection] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [page, setPage] = useState(1)

  // Add/Edit modal
  const [modalOpen, setModalOpen] = useState(false)
  const [editingStudent, setEditingStudent] = useState<StudentRow | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [form, setForm] = useState<StudentFormState>({
    usn: '',
    full_name: '',
    admission_year: '2023',
    academic_batch: COLLEGE_CONFIG.admissionBatch,
    current_semester: '5',
    section_id: '',
    academic_year_id: '',
    email: '',
    academic_status: 'active',
  })

  // Confirm status toggle modal
  const [confirmStudent, setConfirmStudent] = useState<StudentRow | null>(null)
  const [importing, setImporting] = useState(false)

  const loadData = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)

    const [deptRes, secRes, yearRes, stuRes] = await Promise.all([
      supabase.from('departments').select('*').eq('code', 'CSE').maybeSingle(),
      supabase.from('sections').select('*').order('name'),
      supabase.from('academic_years').select('*').order('year_label', { ascending: false }),
      supabase
        .from('students')
        .select('*, sections(name), academic_years(year_label), departments(code, name)')
        .eq('is_demo', false)
        .order('usn'),
    ])

    if (deptRes.error) setError(deptRes.error.message)
    if (stuRes.error) setError(stuRes.error.message)

    setDepartment((deptRes.data as DepartmentRow | null) ?? null)
    setSections((secRes.data as SectionRow[] | null) ?? [])
    setAcademicYears((yearRes.data as AcademicYearRow[] | null) ?? [])
    setStudents((stuRes.data as StudentRow[] | null) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return students.filter((s) => {
      if (q && !s.usn.toLowerCase().includes(q) && !s.full_name.toLowerCase().includes(q)) {
        return false
      }
      if (filterSemester !== 'all' && String(s.current_semester) !== filterSemester) {
        return false
      }
      if (filterSection !== 'all' && s.section_id !== filterSection) {
        return false
      }
      if (filterStatus !== 'all' && s.academic_status !== filterStatus) {
        return false
      }
      return true
    })
  }, [students, searchQuery, filterSemester, filterSection, filterStatus])

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE))
  const paginatedStudents = filteredStudents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const openAddModal = () => {
    setEditingStudent(null)
    setFormError(null)
    const defaultSection = sections.find((s) => s.is_active)?.id ?? ''
    const defaultYear = academicYears.find((y) => y.is_current)?.id ?? academicYears[0]?.id ?? ''
    setForm({
      usn: '',
      full_name: '',
      admission_year: '2023',
      academic_batch: COLLEGE_CONFIG.admissionBatch,
      current_semester: '5',
      section_id: defaultSection,
      academic_year_id: defaultYear,
      email: '',
      academic_status: 'active',
    })
    setModalOpen(true)
  }

  const openEditModal = (student: StudentRow) => {
    setEditingStudent(student)
    setFormError(null)
    setForm({
      usn: student.usn,
      full_name: student.full_name,
      admission_year: String(student.admission_year),
      academic_batch: student.academic_batch,
      current_semester: String(student.current_semester),
      section_id: student.section_id,
      academic_year_id: student.academic_year_id ?? '',
      email: student.email ?? '',
      academic_status: student.academic_status,
    })
    setModalOpen(true)
  }

  const validateUsn = (rawUsn: string): string | null => {
    const clean = rawUsn.trim().toUpperCase()
    if (!clean) return 'USN is required.'
    const pattern = department?.usn_pattern || '^[0-9][A-Z]{2}[0-9]{2}[A-Z]{2}[0-9]{3}$'
    try {
      const regex = new RegExp(pattern)
      if (!regex.test(clean)) {
        return `Invalid USN format "${clean}". Expected pattern like ${COLLEGE_CONFIG.exampleUsn}.`
      }
    } catch {
      // Fallback if custom regex in DB is invalid
    }
    return null
  }

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setSuccess(null)

    if (!supabase || !department || !user) {
      setFormError('Supabase or department configuration is missing.')
      return
    }

    const cleanUsn = form.usn.trim().toUpperCase()
    const usnErr = validateUsn(cleanUsn)
    if (usnErr) {
      setFormError(usnErr)
      return
    }
    if (!form.full_name.trim()) {
      setFormError('Student name is required.')
      return
    }
    const admYear = Number(form.admission_year)
    if (!Number.isInteger(admYear) || admYear < 2000 || admYear > 2100) {
      setFormError('Please enter a valid admission year.')
      return
    }
    const semNum = Number(form.current_semester)
    if (!Number.isInteger(semNum) || semNum < 1 || semNum > 8) {
      setFormError('Current semester must be between 1 and 8.')
      return
    }
    if (!form.section_id) {
      setFormError('Please select a section.')
      return
    }

    setSaving(true)

    const payload = {
      usn: cleanUsn,
      full_name: form.full_name.trim(),
      department_id: department.id,
      admission_year: admYear,
      academic_batch: form.academic_batch.trim() || `${admYear}–${String(admYear + 1).slice(-2)}`,
      current_semester: semNum,
      section_id: form.section_id,
      academic_year_id: form.academic_year_id || null,
      email: form.email.trim().toLowerCase() || null,
      academic_status: form.academic_status,
      is_demo: false,
    }

    if (editingStudent) {
      const { error: updErr } = await supabase
        .from('students')
        .update(payload)
        .eq('id', editingStudent.id)

      if (updErr) {
        setSaving(false)
        setFormError(
          updErr.code === '23505'
            ? `A student with USN ${cleanUsn} already exists.`
            : updErr.message,
        )
        return
      }

      await recordAuditLog({
        actorProfileId: user.id,
        actorRole: user.role,
        action: 'STUDENT_UPDATED',
        entityType: 'students',
        entityId: editingStudent.id,
        previousValues: { usn: editingStudent.usn, full_name: editingStudent.full_name },
        updatedValues: { usn: payload.usn, full_name: payload.full_name },
      })
      setSuccess(`Updated student ${cleanUsn} successfully.`)
    } else {
      const { data: inserted, error: insErr } = await supabase
        .from('students')
        .insert(payload)
        .select('id')
        .single()

      if (insErr) {
        setSaving(false)
        setFormError(
          insErr.code === '23505'
            ? `Duplicate USN rejected: ${cleanUsn} already exists.`
            : insErr.message,
        )
        return
      }

      await recordAuditLog({
        actorProfileId: user.id,
        actorRole: user.role,
        action: 'STUDENT_ADDED',
        entityType: 'students',
        entityId: inserted?.id,
        updatedValues: { usn: payload.usn, full_name: payload.full_name },
      })
      setSuccess(`Added student ${cleanUsn} successfully.`)
    }

    setSaving(false)
    setModalOpen(false)
    await loadData()
  }

  const handleToggleStatus = async (student: StudentRow) => {
    if (!supabase || !user) return
    const nextStatus = student.academic_status === 'active' ? 'inactive' : 'active'

    const { error: updErr } = await supabase
      .from('students')
      .update({ academic_status: nextStatus })
      .eq('id', student.id)

    setConfirmStudent(null)

    if (updErr) {
      setError(updErr.message)
      return
    }

    await recordAuditLog({
      actorProfileId: user.id,
      actorRole: user.role,
      action: nextStatus === 'inactive' ? 'STUDENT_DEACTIVATED' : 'STUDENT_ACTIVATED',
      entityType: 'students',
      entityId: student.id,
      previousValues: { academic_status: student.academic_status },
      updatedValues: { academic_status: nextStatus },
    })
    setSuccess(`Student ${student.usn} marked as ${nextStatus}.`)
    await loadData()
  }

  const handleExport = (format: 'csv' | 'xlsx') => {
    const rows = filteredStudents.map((s) => ({
      USN: s.usn,
      Name: s.full_name,
      Department: s.departments?.code ?? 'CSE',
      'Admission Year': s.admission_year,
      Batch: s.academic_batch,
      Semester: s.current_semester,
      Section: s.sections?.name ?? '',
      'Academic Year': s.academic_years?.year_label ?? '',
      Email: s.email ?? '',
      Status: s.academic_status,
    }))
    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Students')
    XLSX.writeFile(wb, `smartedu_students_${new Date().toISOString().slice(0, 10)}.${format}`)
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !supabase || !department || !user) return

    setError(null)
    setSuccess(null)
    setImporting(true)

    try {
      const buffer = await file.arrayBuffer()
      const wb = XLSX.read(buffer, { type: 'array' })
      const firstSheet = wb.Sheets[wb.SheetNames[0]]
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet)

      if (rawRows.length === 0) {
        setError('The uploaded file has no data rows.')
        setImporting(false)
        return
      }

      const sectionMap = new Map(sections.map((s) => [s.name.toUpperCase(), s.id]))
      const yearMap = new Map(academicYears.map((y) => [y.year_label, y.id]))
      const defaultYearId = academicYears.find((y) => y.is_current)?.id ?? null

      const toInsert: Record<string, unknown>[] = []
      const errors: string[] = []
      const seenUsns = new Set(students.map((s) => s.usn.toUpperCase()))

      rawRows.forEach((row, idx) => {
        const rowNum = idx + 2
        const usn = String(row.USN ?? row.usn ?? '').trim().toUpperCase()
        const fullName = String(row.Name ?? row.full_name ?? row.name ?? '').trim()
        const secName = String(row.Section ?? row.section ?? 'A').trim().toUpperCase()
        const semNum = Number(row.Semester ?? row.semester ?? row.current_semester ?? 1)
        const admYear = Number(row['Admission Year'] ?? row.admission_year ?? 2023)
        const batch = String(row.Batch ?? row.academic_batch ?? `${admYear}–${String(admYear + 1).slice(-2)}`).trim()
        const yearLabel = String(row['Academic Year'] ?? row.academic_year ?? '').trim()
        const emailVal = String(row.Email ?? row.email ?? '').trim().toLowerCase()

        const usnErr = validateUsn(usn)
        if (usnErr) {
          errors.push(`Row ${rowNum}: ${usnErr}`)
          return
        }
        if (seenUsns.has(usn)) {
          errors.push(`Row ${rowNum}: Duplicate USN ${usn}.`)
          return
        }
        if (!fullName) {
          errors.push(`Row ${rowNum}: Missing student name for ${usn}.`)
          return
        }
        const sectionId = sectionMap.get(secName)
        if (!sectionId) {
          errors.push(`Row ${rowNum}: Unknown section "${secName}".`)
          return
        }
        if (!Number.isInteger(semNum) || semNum < 1 || semNum > 8) {
          errors.push(`Row ${rowNum}: Invalid semester "${semNum}" (must be 1–8).`)
          return
        }

        seenUsns.add(usn)
        toInsert.push({
          usn,
          full_name: fullName,
          department_id: department.id,
          admission_year: admYear,
          academic_batch: batch,
          current_semester: semNum,
          section_id: sectionId,
          academic_year_id: yearMap.get(yearLabel) ?? defaultYearId,
          email: emailVal || null,
          academic_status: 'active',
          is_demo: false,
        })
      })

      if (toInsert.length > 0) {
        const { error: insErr } = await supabase.from('students').insert(toInsert)
        if (insErr) {
          setError(`Import failed: ${insErr.message}`)
          setImporting(false)
          return
        }
        await recordAuditLog({
          actorProfileId: user.id,
          actorRole: user.role,
          action: 'STUDENTS_BULK_IMPORTED',
          entityType: 'students',
          updatedValues: { imported_count: toInsert.length, skipped_count: errors.length },
        })
      }

      if (errors.length > 0) {
        setError(
          `Imported ${toInsert.length} students. Skipped ${errors.length} invalid row(s): ${errors
            .slice(0, 3)
            .join(' | ')}`,
        )
      } else {
        setSuccess(`Successfully imported ${toInsert.length} student(s).`)
      }

      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse import file.')
    } finally {
      setImporting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Student Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage department students, USNs ({COLLEGE_CONFIG.exampleUsn} format), sections, and
            CSV/Excel imports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleImportFile}
            className="hidden"
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
          >
            {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            Import CSV/Excel
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport('csv')}>
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExport('xlsx')}>
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel
          </Button>
          <Button size="sm" onClick={openAddModal}>
            <Plus className="h-4 w-4" />
            Add Student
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

      {/* Search & Filters */}
      <Card>
        <CardContent className="pt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
            <Input
              placeholder="Search by USN or name..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setPage(1)
              }}
              className="pl-9"
            />
          </div>

          <select
            value={filterSemester}
            onChange={(e) => {
              setFilterSemester(e.target.value)
              setPage(1)
            }}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
            aria-label="Filter by semester"
          >
            <option value="all">All Semesters (1–8)</option>
            {COLLEGE_CONFIG.semesters.map((sem) => (
              <option key={sem} value={String(sem)}>
                Semester {sem}
              </option>
            ))}
          </select>

          <select
            value={filterSection}
            onChange={(e) => {
              setFilterSection(e.target.value)
              setPage(1)
            }}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
            aria-label="Filter by section"
          >
            <option value="all">All Sections</option>
            {sections.length > 0
              ? sections.map((sec) => (
                  <option key={sec.id} value={sec.id}>
                    Section {sec.name}
                  </option>
                ))
              : COLLEGE_CONFIG.sections.map((name) => (
                  <option key={name} value={name}>
                    Section {name}
                  </option>
                ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => {
              setFilterStatus(e.target.value)
              setPage(1)
            }}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
            aria-label="Filter by status"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="graduated">Graduated</option>
            <option value="dropped">Dropped</option>
          </select>
        </CardContent>
      </Card>

      {/* Students Table */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">
              Students ({filteredStudents.length})
            </CardTitle>
            <CardDescription>
              Click any student row or View button to open their complete academic profile.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading students...
            </div>
          ) : paginatedStudents.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No student records found matching your filters. Click &ldquo;Add Student&rdquo; or
              import a CSV/Excel sheet to get started.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                      <th className="py-3 px-3">USN</th>
                      <th className="py-3 px-3">Student Name</th>
                      <th className="py-3 px-3">Sem</th>
                      <th className="py-3 px-3">Section</th>
                      <th className="py-3 px-3">Batch</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {paginatedStudents.map((stu) => (
                      <tr
                        key={stu.id}
                        className="hover:bg-secondary/40 transition-colors cursor-pointer"
                        onClick={() => navigate(`/students/${stu.usn}`)}
                      >
                        <td className="py-3 px-3 font-mono font-medium text-foreground">
                          {stu.usn}
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-medium text-foreground">{stu.full_name}</div>
                          {stu.email && (
                            <div className="text-xs text-muted-foreground">{stu.email}</div>
                          )}
                        </td>
                        <td className="py-3 px-3">Sem {stu.current_semester}</td>
                        <td className="py-3 px-3">Sec {stu.sections?.name ?? '—'}</td>
                        <td className="py-3 px-3 text-muted-foreground">{stu.academic_batch}</td>
                        <td className="py-3 px-3">
                          <Badge
                            variant={stu.academic_status === 'active' ? 'success' : 'secondary'}
                            className="capitalize"
                          >
                            {stu.academic_status}
                          </Badge>
                        </td>
                        <td
                          className="py-3 px-3 text-right space-x-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            variant="ghost"
                            size="icon"
                            title="View Profile"
                            onClick={() => navigate(`/students/${stu.usn}`)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Edit Student"
                            onClick={() => openEditModal(stu)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title={
                              stu.academic_status === 'active'
                                ? 'Deactivate Student'
                                : 'Activate Student'
                            }
                            onClick={() => setConfirmStudent(stu)}
                          >
                            {stu.academic_status === 'active' ? (
                              <UserX className="h-4 w-4 text-destructive" />
                            ) : (
                              <UserCheck className="h-4 w-4 text-emerald-600" />
                            )}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t border-border mt-4 text-xs text-muted-foreground">
                  <span>
                    Page {page} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => p - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Student Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-lg">
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="text-base">
                  {editingStudent ? `Edit Student — ${editingStudent.usn}` : 'Add New Student'}
                </CardTitle>
                <CardDescription>
                  USN must be unique and match the configured format (e.g. {COLLEGE_CONFIG.exampleUsn}).
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setModalOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveStudent} className="space-y-4">
                {formError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </Alert>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="stu-usn">USN *</Label>
                    <Input
                      id="stu-usn"
                      placeholder={COLLEGE_CONFIG.exampleUsn}
                      value={form.usn}
                      onChange={(e) => setForm({ ...form, usn: e.target.value.toUpperCase() })}
                      disabled={saving}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="stu-name">Full Name *</Label>
                    <Input
                      id="stu-name"
                      placeholder="Student full name"
                      value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                      disabled={saving}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="stu-sem">Current Semester *</Label>
                    <select
                      id="stu-sem"
                      value={form.current_semester}
                      onChange={(e) => setForm({ ...form, current_semester: e.target.value })}
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                    >
                      {COLLEGE_CONFIG.semesters.map((s) => (
                        <option key={s} value={String(s)}>
                          Semester {s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="stu-sec">Section *</Label>
                    <select
                      id="stu-sec"
                      value={form.section_id}
                      onChange={(e) => setForm({ ...form, section_id: e.target.value })}
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                    >
                      <option value="">Select section</option>
                      {sections.map((sec) => (
                        <option key={sec.id} value={sec.id}>
                          Section {sec.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="stu-adm">Admission Year *</Label>
                    <Input
                      id="stu-adm"
                      type="number"
                      value={form.admission_year}
                      onChange={(e) => setForm({ ...form, admission_year: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="stu-batch">Academic Batch *</Label>
                    <Input
                      id="stu-batch"
                      placeholder="2023–24"
                      value={form.academic_batch}
                      onChange={(e) => setForm({ ...form, academic_batch: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="stu-ay">Academic Year</Label>
                    <select
                      id="stu-ay"
                      value={form.academic_year_id}
                      onChange={(e) => setForm({ ...form, academic_year_id: e.target.value })}
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                    >
                      <option value="">Select academic year</option>
                      {academicYears.map((y) => (
                        <option key={y.id} value={y.id}>
                          {y.year_label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="stu-status">Academic Status</Label>
                    <select
                      id="stu-status"
                      value={form.academic_status}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          academic_status: e.target.value as StudentFormState['academic_status'],
                        })
                      }
                      className="h-10 w-full rounded-lg border border-input bg-card px-3 text-sm"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                      <option value="graduated">Graduated</option>
                      <option value="dropped">Dropped</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="stu-email">Student Email (Optional)</Label>
                  <Input
                    id="stu-email"
                    type="email"
                    placeholder="student@rymec.edu.in"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving...' : editingStudent ? 'Update Student' : 'Add Student'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Confirm Deactivate/Activate Dialog */}
      {confirmStudent && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-sm shadow-lg">
            <CardHeader>
              <CardTitle className="text-base">
                {confirmStudent.academic_status === 'active'
                  ? 'Deactivate Student?'
                  : 'Activate Student?'}
              </CardTitle>
              <CardDescription>
                {confirmStudent.full_name} ({confirmStudent.usn}) will be marked as{' '}
                {confirmStudent.academic_status === 'active' ? 'inactive' : 'active'}.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirmStudent(null)}>
                Cancel
              </Button>
              <Button
                variant={confirmStudent.academic_status === 'active' ? 'destructive' : 'default'}
                onClick={() => handleToggleStatus(confirmStudent)}
              >
                Confirm
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
