import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  HeartHandshake,
  Info,
  Loader2,
  RefreshCw,
  Settings,
  X,
} from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/context/AuthContext'
import {
  DEFAULT_CATEGORY_THRESHOLDS,
  DEFAULT_RISK_THRESHOLDS,
  evaluateStudentAnalytics,
  type CategoryThresholds,
  type RiskThresholds,
} from '@/lib/riskEngine'
import { recordAuditLog } from '@/lib/audit'
import { supabase } from '@/lib/supabase'

interface PredictionRow {
  id: string
  student_id: string
  performance_category: string
  risk_level: string
  risk_score: number
  reasons: string[]
  indicators: Record<string, unknown>
  recommended_intervention: string | null
  students?: { usn: string; full_name: string } | null
  semesters?: { semester_number: number; label: string } | null
}

export function RiskPredictionPage() {
  const { user } = useAuth()
  const isHod = user?.role === 'hod'

  const [predictions, setPredictions] = useState<PredictionRow[]>([])
  const [catCfg, setCatCfg] = useState<CategoryThresholds>(DEFAULT_CATEGORY_THRESHOLDS)
  const [riskCfg, setRiskCfg] = useState<RiskThresholds>(DEFAULT_RISK_THRESHOLDS)
  const [departmentId, setDepartmentId] = useState('')

  const [filterRisk, setFilterRisk] = useState('all')
  const [dataMode, setDataMode] = useState<'real' | 'demo'>('real')
  const [loading, setLoading] = useState(true)
  const [evaluating, setEvaluating] = useState(false)
  const [configOpen, setConfigOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)

    const [deptRes, cfgRes, predRes] = await Promise.all([
      supabase.from('departments').select('id').eq('code', 'CSE').maybeSingle(),
      supabase.from('analytics_configurations').select('*').maybeSingle(),
      supabase
        .from('performance_predictions')
        .select('*, students(usn, full_name), semesters(semester_number, label)')
        .eq('is_demo', dataMode === 'demo')
        .order('risk_score', { ascending: false }),
    ])

    if (deptRes.data?.id) setDepartmentId(deptRes.data.id)
    if (cfgRes.data) {
      if (cfgRes.data.category_thresholds) {
        setCatCfg(cfgRes.data.category_thresholds as CategoryThresholds)
      }
      if (cfgRes.data.risk_thresholds) {
        setRiskCfg(cfgRes.data.risk_thresholds as RiskThresholds)
      }
    }
    if (predRes.error) setError(predRes.error.message)
    setPredictions((predRes.data as PredictionRow[] | null) ?? [])
    setLoading(false)
  }, [dataMode])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const filteredPredictions = useMemo(() => {
    if (filterRisk === 'all') return predictions
    return predictions.filter((p) => p.risk_level === filterRisk)
  }, [predictions, filterRisk])

  const handleRunEvaluation = async () => {
    if (!supabase || !isHod) return
    setError(null)
    setSuccess(null)
    setEvaluating(true)

    try {
      const { data: acadRows, error: acadErr } = await supabase
        .from('student_academic_records')
        .select('*, semesters(semester_number)')
        .eq('is_approved', true)
        .eq('is_demo', false)
        .order('created_at')

      if (acadErr) {
        setError(acadErr.message)
        setEvaluating(false)
        return
      }

      const rows = (acadRows as Record<string, unknown>[] | null) ?? []
      if (rows.length === 0) {
        setError('No approved academic records available to evaluate.')
        setEvaluating(false)
        return
      }

      // Group by student_id to find previous vs latest semester
      const byStudent = new Map<string, Record<string, unknown>[]>()
      for (const r of rows) {
        const sid = String(r.student_id)
        const arr = byStudent.get(sid) ?? []
        arr.push(r)
        byStudent.set(sid, arr)
      }

      const upserts: Record<string, unknown>[] = []

      for (const [studentId, stuRows] of byStudent.entries()) {
        stuRows.sort((a, b) => {
          const sa = (a.semesters as { semester_number?: number } | null)?.semester_number ?? 0
          const sb = (b.semesters as { semester_number?: number } | null)?.semester_number ?? 0
          return sa - sb
        })

        const latest = stuRows[stuRows.length - 1]
        const prev = stuRows.length >= 2 ? stuRows[stuRows.length - 2] : null

        const evalRes = evaluateStudentAnalytics(
          {
            previousSgpa: prev?.sgpa != null ? Number(prev.sgpa) : null,
            currentSgpa: latest.sgpa != null ? Number(latest.sgpa) : null,
            cgpa: latest.cgpa != null ? Number(latest.cgpa) : null,
            avgAttendance:
              latest.avg_attendance != null ? Number(latest.avg_attendance) : null,
            avgInternalPct: null,
            avgAssignmentPct: null,
            backlogCount: Number(latest.backlog_count ?? 0),
          },
          catCfg,
          riskCfg,
        )

        upserts.push({
          student_id: studentId,
          academic_year_id: latest.academic_year_id,
          semester_id: latest.semester_id,
          performance_category: evalRes.performanceCategory,
          risk_level: evalRes.riskLevel,
          risk_score: evalRes.riskScore,
          reasons: evalRes.riskReasons,
          indicators: {
            sgpa: latest.sgpa ?? null,
            cgpa: latest.cgpa ?? null,
            avg_attendance: latest.avg_attendance ?? null,
            backlog_count: latest.backlog_count ?? 0,
          },
          recommended_intervention: evalRes.recommendedIntervention,
          prediction_date: new Date().toISOString(),
          calculation_details: {
            category_reasons: evalRes.categoryReasons,
            thresholds_used: { category: catCfg, risk: riskCfg },
          },
          is_demo: false,
        })
      }

      const { error: upErr } = await supabase
        .from('performance_predictions')
        .upsert(upserts, { onConflict: 'student_id,semester_id,academic_year_id,is_demo' })

      if (upErr) {
        setError(upErr.message)
      } else {
        if (user) {
          await recordAuditLog({
            actorProfileId: user.id,
            actorRole: user.role,
            action: 'RISK_EVALUATION_RUN',
            entityType: 'performance_predictions',
            updatedValues: { evaluated_count: upserts.length },
          })
        }
        setSuccess(`Evaluated ${upserts.length} student(s) using configurable rule-based model.`)
        await loadData()
      }
    } finally {
      setEvaluating(false)
    }
  }

  const handleSaveThresholds = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !departmentId || !user) return
    const { error: err } = await supabase.from('analytics_configurations').upsert(
      {
        department_id: departmentId,
        category_thresholds: catCfg,
        risk_thresholds: riskCfg,
        configured_by: user.id,
      },
      { onConflict: 'department_id' },
    )
    if (err) {
      setError(err.message)
      return
    }
    await recordAuditLog({
      actorProfileId: user.id,
      actorRole: user.role,
      action: 'ANALYTICS_THRESHOLDS_UPDATED',
      entityType: 'analytics_configurations',
      updatedValues: { category_thresholds: catCfg, risk_thresholds: riskCfg },
    })
    setConfigOpen(false)
    setSuccess('Analytics & risk thresholds updated.')
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Academic Risk Prediction
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Explainable, configurable rule-based early warning model supporting faculty review.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
            <button
              type="button"
              onClick={() => setDataMode('real')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                dataMode === 'real'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Real Data
            </button>
            <button
              type="button"
              onClick={() => setDataMode('demo')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                dataMode === 'demo'
                  ? 'bg-amber-500 text-white'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Demo Data
            </button>
          </div>
          {isHod && (
            <>
              <Button variant="outline" size="sm" onClick={() => setConfigOpen(true)}>
                <Settings className="h-4 w-4" />
                Configure Thresholds
              </Button>
              <Button size="sm" onClick={handleRunEvaluation} disabled={evaluating}>
                {evaluating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                {evaluating ? 'Evaluating...' : 'Run Risk Evaluation'}
              </Button>
            </>
          )}
        </div>
      </div>

      <Alert variant="info">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <span className="text-xs">
          <strong>Rule-Based Support Model:</strong> Risk scores are computed from attendance,
          SGPA/CGPA, backlogs, and semester trends to assist faculty mentoring—never as an automated
          failure label.
        </span>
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

      <div className="flex gap-2">
        {['all', 'High Risk', 'Medium Risk', 'Low Risk'].map((level) => (
          <Button
            key={level}
            size="sm"
            variant={filterRisk === level ? 'default' : 'outline'}
            onClick={() => setFilterRisk(level)}
          >
            {level === 'all' ? 'All Levels' : level}
          </Button>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Student Risk & Category Assessments ({filteredPredictions.length})
          </CardTitle>
          <CardDescription>
            Ordered from highest risk score to lowest.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading risk assessments...
            </div>
          ) : filteredPredictions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No academic risk assessments available yet. Approve academic records and click
              &ldquo;Run Risk Evaluation&rdquo;.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredPredictions.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg border border-border p-4 space-y-2 hover:bg-secondary/20"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Link
                        to={`/students/${p.students?.usn ?? ''}`}
                        className="font-semibold text-sm hover:underline"
                      >
                        {p.students?.full_name ?? 'Student'}
                      </Link>
                      <span className="font-mono text-xs text-muted-foreground ml-2">
                        {p.students?.usn}
                      </span>
                      <span className="text-xs text-muted-foreground ml-2">
                        · {p.semesters?.label ?? ''}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{p.performance_category}</Badge>
                      <Badge
                        variant={
                          p.risk_level === 'High Risk'
                            ? 'destructive'
                            : p.risk_level === 'Medium Risk'
                              ? 'warning'
                              : 'success'
                        }
                      >
                        {p.risk_level} ({p.risk_score}/100)
                      </Badge>
                    </div>
                  </div>

                  <div className="text-xs text-muted-foreground flex flex-wrap gap-4">
                    <span>
                      SGPA:{' '}
                      {p.indicators?.sgpa != null ? String(p.indicators.sgpa) : 'Not available'}
                    </span>
                    <span>
                      CGPA:{' '}
                      {p.indicators?.cgpa != null ? String(p.indicators.cgpa) : 'Not available'}
                    </span>
                    <span>
                      Attendance:{' '}
                      {p.indicators?.avg_attendance != null
                        ? `${p.indicators.avg_attendance}%`
                        : 'Not available'}
                    </span>
                    <span>Backlogs: {String(p.indicators?.backlog_count ?? 0)}</span>
                  </div>

                  <ul className="text-xs list-disc pl-4 space-y-0.5 text-foreground">
                    {(p.reasons ?? []).map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>

                  {p.recommended_intervention && (
                    <div className="flex items-center justify-between pt-2 border-t border-border text-xs">
                      <span className="text-muted-foreground">
                        <strong>Recommended:</strong> {p.recommended_intervention}
                      </span>
                      <Link to="/interventions">
                        <Button variant="ghost" size="sm">
                          <HeartHandshake className="h-3.5 w-3.5" />
                          Record Intervention
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {configOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-lg">
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle className="text-base">Configure Category & Risk Thresholds</CardTitle>
                <CardDescription>
                  HOD-configurable institutional analytics thresholds.
                </CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setConfigOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSaveThresholds} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Excellent Min CGPA</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={catCfg.excellent_min_cgpa}
                      onChange={(e) =>
                        setCatCfg({ ...catCfg, excellent_min_cgpa: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Excellent Min Att %</Label>
                    <Input
                      type="number"
                      value={catCfg.excellent_min_attendance}
                      onChange={(e) =>
                        setCatCfg({ ...catCfg, excellent_min_attendance: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Attendance Warning %</Label>
                    <Input
                      type="number"
                      value={riskCfg.min_attendance_warning}
                      onChange={(e) =>
                        setRiskCfg({ ...riskCfg, min_attendance_warning: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Critical Attendance %</Label>
                    <Input
                      type="number"
                      value={riskCfg.critical_attendance}
                      onChange={(e) =>
                        setRiskCfg({ ...riskCfg, critical_attendance: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Low SGPA Threshold</Label>
                    <Input
                      type="number"
                      step="0.1"
                      value={riskCfg.low_sgpa_threshold}
                      onChange={(e) =>
                        setRiskCfg({ ...riskCfg, low_sgpa_threshold: Number(e.target.value) })
                      }
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">High Risk Score Min</Label>
                    <Input
                      type="number"
                      value={riskCfg.high_risk_score_min}
                      onChange={(e) =>
                        setRiskCfg({ ...riskCfg, high_risk_score_min: Number(e.target.value) })
                      }
                    />
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setConfigOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Save Thresholds</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}
