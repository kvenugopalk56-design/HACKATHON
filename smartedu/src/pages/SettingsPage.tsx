import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertCircle, CheckCircle2, Loader2, Moon, Settings, Sun } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { recordAuditLog } from '@/lib/audit'
import { supabase } from '@/lib/supabase'
import type { DepartmentRow } from '@/types/academic'

export function SettingsPage() {
  const { user } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const isHod = user?.role === 'hod'

  const [dept, setDept] = useState<DepartmentRow | null>(null)
  const [collegeName, setCollegeName] = useState('')
  const [scheme, setScheme] = useState('')
  const [usnPattern, setUsnPattern] = useState('')
  const [contactEmail, setContactEmail] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadSettings = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    const { data, error: fetchErr } = await supabase
      .from('departments')
      .select('*')
      .eq('code', 'CSE')
      .maybeSingle()

    if (fetchErr) setError(fetchErr.message)
    const row = (data as DepartmentRow | null) ?? null
    setDept(row)
    if (row) {
      setCollegeName(row.college_name)
      setScheme(row.scheme)
      setUsnPattern(row.usn_pattern)
      setContactEmail(row.contact_email ?? '')
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadSettings()
  }, [loadSettings])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !dept || !user || !isHod) return
    setSaving(true)
    setError(null)
    setSuccess(null)

    const { error: updErr } = await supabase
      .from('departments')
      .update({
        college_name: collegeName.trim(),
        scheme: scheme.trim(),
        usn_pattern: usnPattern.trim(),
        contact_email: contactEmail.trim() || null,
      })
      .eq('id', dept.id)

    setSaving(false)
    if (updErr) {
      setError(updErr.message)
      return
    }

    await recordAuditLog({
      actorProfileId: user.id,
      actorRole: user.role,
      action: 'SETTINGS_UPDATED',
      entityType: 'departments',
      entityId: dept.id,
      updatedValues: { scheme, usn_pattern: usnPattern },
    })
    setSuccess('Institutional settings updated.')
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">System Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Institutional configuration, appearance preferences, and quick links.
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

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance</CardTitle>
          <CardDescription>Default theme is Light; toggle Dark mode anytime.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <span className="text-sm">Current theme: {theme === 'light' ? 'Light' : 'Dark'}</span>
          <Button variant="outline" size="sm" onClick={toggleTheme}>
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            Switch to {theme === 'light' ? 'Dark' : 'Light'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Settings className="h-4 w-4 text-primary" />
            Institutional Configuration
          </CardTitle>
          <CardDescription>
            {isHod
              ? 'HOD can update department metadata and USN validation regex.'
              : 'Read-only for Admin; only HOD can modify core department settings.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading settings...
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="set-college">College Name</Label>
                  <Input
                    id="set-college"
                    value={collegeName}
                    onChange={(e) => setCollegeName(e.target.value)}
                    disabled={!isHod || saving}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-scheme">Scheme</Label>
                  <Input
                    id="set-scheme"
                    value={scheme}
                    onChange={(e) => setScheme(e.target.value)}
                    disabled={!isHod || saving}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-usn">USN Validation Regex</Label>
                  <Input
                    id="set-usn"
                    className="font-mono text-xs"
                    value={usnPattern}
                    onChange={(e) => setUsnPattern(e.target.value)}
                    disabled={!isHod || saving}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-email">Department Contact Email</Label>
                  <Input
                    id="set-email"
                    type="email"
                    placeholder="cse.hod@rymec.edu.in"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    disabled={!isHod || saving}
                  />
                </div>
              </div>

              {isHod && (
                <Button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Settings'}
                </Button>
              )}
            </form>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Related Configuration Modules</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Link to="/semesters">
            <Button variant="outline" size="sm">
              Semesters, Sections & Years
            </Button>
          </Link>
          {isHod && (
            <Link to="/grading-config">
              <Button variant="outline" size="sm">
                Grading & Pass Rules
              </Button>
            </Link>
          )}
          <Link to="/demo-data">
            <Button variant="outline" size="sm">
              Demo Data Management
            </Button>
          </Link>
        </CardContent>
      </Card>
    </div>
  )
}
