import React, { useCallback, useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Loader2, Plus, Trash2 } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { COLLEGE_CONFIG } from '@/config/college'
import { useAuth } from '@/context/AuthContext'
import type { GradeBand, PassCriteria } from '@/lib/academicCalc'
import { recordAuditLog } from '@/lib/audit'
import { supabase } from '@/lib/supabase'

export function GradingConfigPage() {
  const { user } = useAuth()
  const [departmentId, setDepartmentId] = useState<string>('')
  const [isVerified, setIsVerified] = useState(false)
  const [gradeScale, setGradeScale] = useState<GradeBand[]>([])
  const [passCriteria, setPassCriteria] = useState<PassCriteria>({})

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadConfig = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    const { data: dept } = await supabase
      .from('departments')
      .select('id')
      .eq('code', 'CSE')
      .maybeSingle()

    if (dept?.id) {
      setDepartmentId(dept.id)
      const { data: cfg } = await supabase
        .from('grading_configurations')
        .select('*')
        .eq('department_id', dept.id)
        .eq('scheme', COLLEGE_CONFIG.scheme)
        .maybeSingle()

      if (cfg) {
        setIsVerified(Boolean(cfg.is_verified))
        setGradeScale((cfg.grade_scale as GradeBand[] | null) ?? [])
        setPassCriteria((cfg.pass_criteria as PassCriteria | null) ?? {})
      }
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadConfig()
  }, [loadConfig])

  const addBand = () => {
    setGradeScale((prev) => [
      ...prev,
      { min_percentage: 0, max_percentage: 100, grade_letter: '', grade_point: 0 },
    ])
  }

  const updateBand = (index: number, field: keyof GradeBand, val: string) => {
    setGradeScale((prev) =>
      prev.map((band, idx) =>
        idx === index
          ? {
              ...band,
              [field]: field === 'grade_letter' ? val.toUpperCase() : Number(val),
            }
          : band,
      ),
    )
  }

  const removeBand = (index: number) => {
    setGradeScale((prev) => prev.filter((_, idx) => idx !== index))
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !departmentId || !user) return
    setError(null)
    setSuccess(null)
    setSaving(true)

    const { error: upsertErr } = await supabase.from('grading_configurations').upsert(
      {
        department_id: departmentId,
        scheme: COLLEGE_CONFIG.scheme,
        is_verified: isVerified,
        grade_scale: gradeScale,
        pass_criteria: passCriteria,
        configured_by: user.id,
      },
      { onConflict: 'department_id,scheme' },
    )

    setSaving(false)
    if (upsertErr) {
      setError(upsertErr.message)
      return
    }

    await recordAuditLog({
      actorProfileId: user.id,
      actorRole: user.role,
      action: 'GRADING_CONFIG_UPDATED',
      entityType: 'grading_configurations',
      updatedValues: { scheme: COLLEGE_CONFIG.scheme, is_verified: isVerified },
    })
    setSuccess('Grading configuration saved.')
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading grading configuration...
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Grading & Pass Rules Configuration
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Configure and verify official VTU grade boundaries and pass criteria before enabling
          SGPA/CGPA calculations.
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

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pass Criteria ({COLLEGE_CONFIG.scheme})</CardTitle>
            <CardDescription>
              Leave blank if a specific minimum percentage does not apply.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="min-total">Min Total %</Label>
              <Input
                id="min-total"
                type="number"
                value={passCriteria.min_total_percentage ?? ''}
                onChange={(e) =>
                  setPassCriteria({
                    ...passCriteria,
                    min_total_percentage:
                      e.target.value === '' ? undefined : Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="min-int">Min Internal %</Label>
              <Input
                id="min-int"
                type="number"
                value={passCriteria.min_internal_percentage ?? ''}
                onChange={(e) =>
                  setPassCriteria({
                    ...passCriteria,
                    min_internal_percentage:
                      e.target.value === '' ? undefined : Number(e.target.value),
                  })
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="min-ext">Min External %</Label>
              <Input
                id="min-ext"
                type="number"
                value={passCriteria.min_external_percentage ?? ''}
                onChange={(e) =>
                  setPassCriteria({
                    ...passCriteria,
                    min_external_percentage:
                      e.target.value === '' ? undefined : Number(e.target.value),
                  })
                }
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Grade Scale</CardTitle>
              <CardDescription>
                Define percentage ranges, letter grades, and grade points.
              </CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={addBand}>
              <Plus className="h-4 w-4" />
              Add Band
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {gradeScale.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No grade bands configured yet. Click &ldquo;Add Band&rdquo; to enter verified
                VTU grade boundaries.
              </p>
            ) : (
              gradeScale.map((band, idx) => (
                <div key={idx} className="grid grid-cols-5 gap-2 items-center">
                  <Input
                    type="number"
                    placeholder="Min %"
                    value={band.min_percentage}
                    onChange={(e) => updateBand(idx, 'min_percentage', e.target.value)}
                  />
                  <Input
                    type="number"
                    placeholder="Max %"
                    value={band.max_percentage}
                    onChange={(e) => updateBand(idx, 'max_percentage', e.target.value)}
                  />
                  <Input
                    placeholder="Grade (e.g. O)"
                    value={band.grade_letter}
                    onChange={(e) => updateBand(idx, 'grade_letter', e.target.value)}
                  />
                  <Input
                    type="number"
                    step="0.5"
                    placeholder="Points"
                    value={band.grade_point}
                    onChange={(e) => updateBand(idx, 'grade_point', e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => removeBand(idx)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))
            )}

            <label className="flex items-center gap-2 pt-3 text-sm font-medium">
              <input
                type="checkbox"
                checked={isVerified}
                onChange={(e) => setIsVerified(e.target.checked)}
                className="h-4 w-4"
              />
              Mark grading configuration as verified against official VTU rules
            </label>

            <div className="pt-2">
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save Configuration'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  )
}
