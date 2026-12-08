import React, { useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, ShieldCheck, UserCircle } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'

export function UserProfilePage() {
  const { user, refreshProfile } = useAuth()
  const [fullName, setFullName] = useState(user?.fullName ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  if (!user) return null

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    const trimmed = fullName.trim()
    if (!trimmed) {
      setError('Full name cannot be empty.')
      return
    }
    if (!supabase) {
      setError('Supabase is not configured.')
      return
    }

    setSaving(true)
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ full_name: trimmed })
      .eq('id', user.id)

    setSaving(false)

    if (updateError) {
      setError(updateError.message)
      return
    }

    await refreshProfile()
    setSuccess('Display name updated successfully.')
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">My Profile</h1>
        <p className="text-sm text-muted-foreground mt-1">
          View your institutional account details and server-assigned role.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-11 w-11 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                <UserCircle className="h-6 w-6" />
              </div>
              <div>
                <CardTitle className="text-base">{user.fullName}</CardTitle>
                <CardDescription>{user.email}</CardDescription>
              </div>
            </div>
            <Badge variant="default" className="uppercase">
              {user.role}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <Alert variant="info">
            <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
            <div className="text-xs">
              <p className="font-medium">Server-Enforced Role Security</p>
              <p className="opacity-90 mt-0.5">
                Your role ({user.role.toUpperCase()}) and department ({user.department}) are locked
                by PostgreSQL Row Level Security and cannot be modified from the client.
              </p>
            </div>
          </Alert>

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

          <form onSubmit={handleSaveName} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-name">Full Name</Label>
                <Input
                  id="profile-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  disabled={saving}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-email">Official Email</Label>
                <Input id="profile-email" value={user.email} disabled />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-role">Assigned Role</Label>
                <Input id="profile-role" value={user.role.toUpperCase()} disabled />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-dept">Department</Label>
                <Input id="profile-dept" value={user.department} disabled />
              </div>
            </div>

            <Button type="submit" disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Display Name'
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
