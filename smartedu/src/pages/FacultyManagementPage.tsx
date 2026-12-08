import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Edit2,
  Loader2,
  Plus,
  Search,
  UserCheck,
  UserX,
  X,
} from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'
import { recordAuditLog } from '@/lib/audit'
import { supabase } from '@/lib/supabase'
import type { DepartmentRow, FacultyRow } from '@/types/academic'

export function FacultyManagementPage() {
  const { user } = useAuth()
  const [facultyList, setFacultyList] = useState<FacultyRow[]>([])
  const [department, setDepartment] = useState<DepartmentRow | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  // Add/Edit Modal
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<FacultyRow | null>(null)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const [facultyCode, setFacultyCode] = useState('')
  const [fullName, setFullName] = useState('')
  const [officialEmail, setOfficialEmail] = useState('')
  const [designation, setDesignation] = useState('Assistant Professor')
  const [tempPassword, setTempPassword] = useState('')

  const loadData = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)

    const [deptRes, facRes] = await Promise.all([
      supabase.from('departments').select('*').eq('code', 'CSE').maybeSingle(),
      supabase.from('faculty').select('*, departments(code, name)').order('full_name'),
    ])

    if (facRes.error) setError(facRes.error.message)
    setDepartment((deptRes.data as DepartmentRow | null) ?? null)
    setFacultyList((facRes.data as FacultyRow[] | null) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const filteredFaculty = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return facultyList
    return facultyList.filter(
      (f) =>
        f.full_name.toLowerCase().includes(q) ||
        f.faculty_code.toLowerCase().includes(q) ||
        f.official_email.toLowerCase().includes(q),
    )
  }, [facultyList, searchQuery])

  const openAddModal = () => {
    setEditing(null)
    setFormError(null)
    setFacultyCode('')
    setFullName('')
    setOfficialEmail('')
    setDesignation('Assistant Professor')
    setTempPassword('')
    setModalOpen(true)
  }

  const openEditModal = (fac: FacultyRow) => {
    setEditing(fac)
    setFormError(null)
    setFacultyCode(fac.faculty_code)
    setFullName(fac.full_name)
    setOfficialEmail(fac.official_email)
    setDesignation(fac.designation)
    setTempPassword('')
    setModalOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setSuccess(null)

    if (!supabase || !department || !user) return

    const code = facultyCode.trim().toUpperCase()
    const name = fullName.trim()
    const email = officialEmail.trim().toLowerCase()
    const desig = designation.trim()

    if (!code || !name || !email || !desig) {
      setFormError('Faculty ID, full name, official email, and designation are required.')
      return
    }

    setSaving(true)

    if (editing) {
      const { error: updErr } = await supabase
        .from('faculty')
        .update({
          faculty_code: code,
          full_name: name,
          designation: desig,
        })
        .eq('id', editing.id)

      setSaving(false)
      if (updErr) {
        setFormError(updErr.message)
        return
      }

      await recordAuditLog({
        actorProfileId: user.id,
        actorRole: user.role,
        action: 'FACULTY_UPDATED',
        entityType: 'faculty',
        entityId: editing.id,
        updatedValues: { faculty_code: code, full_name: name, designation: desig },
      })
      setSuccess(`Updated faculty ${name} (${code}).`)
      setModalOpen(false)
      await loadData()
      return
    }

    // Create new faculty account securely via Edge Function
    if (tempPassword && tempPassword.length < 8) {
      setSaving(false)
      setFormError('Temporary password must be at least 8 characters (or leave blank to send invite).')
      return
    }

    const { data, error: fnErr } = await supabase.functions.invoke('create-faculty-account', {
      body: {
        facultyCode: code,
        fullName: name,
        officialEmail: email,
        designation: desig,
        departmentId: department.id,
        temporaryPassword: tempPassword || undefined,
      },
    })

    setSaving(false)

    if (fnErr || data?.error) {
      setFormError(
        data?.error ||
          fnErr?.message ||
          'Edge Function create-faculty-account is not deployed yet. Deploy it with `supabase functions deploy create-faculty-account`.',
      )
      return
    }

    setSuccess(`Faculty account created for ${name} (${email}).`)
    setModalOpen(false)
    await loadData()
  }

  const handleToggleStatus = async (fac: FacultyRow) => {
    if (!supabase || !user) return
    const nextStatus = fac.account_status === 'active' ? 'inactive' : 'active'

    const { error: updErr } = await supabase
      .from('faculty')
      .update({ account_status: nextStatus })
      .eq('id', fac.id)

    if (updErr) {
      setError(updErr.message)
      return
    }

    if (fac.profile_id && user.role === 'hod') {
      await supabase
        .from('profiles')
        .update({ is_active: nextStatus === 'active' })
        .eq('id', fac.profile_id)
    }

    await recordAuditLog({
      actorProfileId: user.id,
      actorRole: user.role,
      action: nextStatus === 'active' ? 'FACULTY_ACTIVATED' : 'FACULTY_DEACTIVATED',
      entityType: 'faculty',
      entityId: fac.id,
      previousValues: { account_status: fac.account_status },
      updatedValues: { account_status: nextStatus },
    })

    setSuccess(`Faculty ${fac.full_name} is now ${nextStatus}.`)
    await loadData()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Faculty Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Provision faculty accounts via Supabase Auth, edit designations, and manage account
            status.
          </p>
        </div>

        <div className="flex gap-2">
          <Link to="/faculty-assignments">
            <Button variant="outline" size="sm">
              <UserCheck className="h-4 w-4" />
              View Assignments
            </Button>
          </Link>
          <Button size="sm" onClick={openAddModal}>
            <Plus className="h-4 w-4" />
            Add / Invite Faculty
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

      <Card>
        <CardContent className="pt-6">
          <div className="relative max-w-md">
            <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
            <Input
              placeholder="Search by Faculty ID, name, or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Department Faculty ({filteredFaculty.length})</CardTitle>
          <CardDescription>
            Passwords are never stored in PostgreSQL; accounts are managed by Supabase Auth.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading faculty...
            </div>
          ) : filteredFaculty.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No faculty records found. Click &ldquo;Add / Invite Faculty&rdquo; to provision a
              faculty account.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="py-3 px-3">Faculty ID</th>
                    <th className="py-3 px-3">Full Name</th>
                    <th className="py-3 px-3">Official Email</th>
                    <th className="py-3 px-3">Designation</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredFaculty.map((fac) => (
                    <tr key={fac.id} className="hover:bg-secondary/40">
                      <td className="py-3 px-3 font-mono font-medium">{fac.faculty_code}</td>
                      <td className="py-3 px-3 font-medium">{fac.full_name}</td>
                      <td className="py-3 px-3 text-muted-foreground">{fac.official_email}</td>
                      <td className="py-3 px-3">{fac.designation}</td>
                      <td className="py-3 px-3">
                        <Badge
                          variant={fac.account_status === 'active' ? 'success' : 'secondary'}
                          className="capitalize"
                        >
                          {fac.account_status}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-right space-x-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Edit Faculty"
                          onClick={() => openEditModal(fac)}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title={
                            fac.account_status === 'active'
                              ? 'Deactivate Faculty'
                              : 'Activate Faculty'
                          }
                          onClick={() => handleToggleStatus(fac)}
                        >
                          {fac.account_status === 'active' ? (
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
          )}
        </CardContent>
      </Card>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-md shadow-lg">
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="text-base">
                  {editing ? `Edit Faculty — ${editing.faculty_code}` : 'Add / Invite Faculty'}
                </CardTitle>
                <CardDescription>
                  {editing
                    ? 'Update faculty ID, name, or designation.'
                    : 'Provisions a Supabase Auth account with server-assigned faculty role.'}
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setModalOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="space-y-4">
                {formError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </Alert>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="fac-code">Faculty ID *</Label>
                  <Input
                    id="fac-code"
                    placeholder="CSE-FAC-01"
                    value={facultyCode}
                    onChange={(e) => setFacultyCode(e.target.value.toUpperCase())}
                    disabled={saving}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="fac-name">Full Name *</Label>
                  <Input
                    id="fac-name"
                    placeholder="Dr. / Prof. Full Name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    disabled={saving}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="fac-email">Official Email *</Label>
                  <Input
                    id="fac-email"
                    type="email"
                    placeholder="faculty@rymec.edu.in"
                    value={officialEmail}
                    onChange={(e) => setOfficialEmail(e.target.value)}
                    disabled={saving || Boolean(editing)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="fac-desig">Designation *</Label>
                  <Input
                    id="fac-desig"
                    placeholder="Assistant Professor"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    disabled={saving}
                  />
                </div>

                {!editing && (
                  <div className="space-y-1.5">
                    <Label htmlFor="fac-pass">Temporary Password (Optional)</Label>
                    <Input
                      id="fac-pass"
                      type="password"
                      placeholder="Min 8 chars (leave blank to send invite email)"
                      value={tempPassword}
                      onChange={(e) => setTempPassword(e.target.value)}
                      disabled={saving}
                    />
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={saving}>
                    {saving ? 'Saving...' : editing ? 'Update Faculty' : 'Provision Account'}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
