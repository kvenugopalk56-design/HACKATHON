import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Info,
  Loader2,
  Mail,
  RefreshCw,
} from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { supabase } from '@/lib/supabase'

interface EmailNotifRow {
  id: string
  faculty_id: string | null
  assignment_id: string | null
  recipient_email: string
  email_subject: string
  email_status: 'Pending' | 'Processing' | 'Sent' | 'Failed'
  provider_message_id: string | null
  attempt_count: number
  last_attempt_at: string | null
  failure_reason: string | null
  created_at: string
  faculty?: { full_name: string; faculty_code: string } | null
  faculty_assignments?: {
    academic_year_id: string
    semester_id: string
    subjects?: { subject_code: string; subject_name: string } | null
    semesters?: { label: string } | null
    sections?: { name: string } | null
    academic_years?: { year_label: string } | null
  } | null
}

export function EmailHistoryPage() {
  const [rows, setRows] = useState<EmailNotifRow[]>([])
  const [loading, setLoading] = useState(true)
  const [retryingId, setRetryingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  const [filterStatus, setFilterStatus] = useState('all')
  const [filterFaculty, setFilterFaculty] = useState('')
  const [filterDate, setFilterDate] = useState('')

  const loadHistory = useCallback(async () => {
    if (!supabase) {
      setError('Supabase is not configured.')
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)

    const { data, error: fetchErr } = await supabase
      .from('email_notifications')
      .select(
        `
        *,
        faculty(full_name, faculty_code),
        faculty_assignments(
          academic_year_id,
          semester_id,
          subjects(subject_code, subject_name),
          semesters(label),
          sections(name),
          academic_years(year_label)
        )
      `,
      )
      .order('created_at', { ascending: false })

    if (fetchErr) setError(fetchErr.message)
    setRows((data as EmailNotifRow[] | null) ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadHistory()
  }, [loadHistory])

  const filtered = useMemo(() => {
    const q = filterFaculty.trim().toLowerCase()
    return rows.filter((r) => {
      if (filterStatus !== 'all' && r.email_status !== filterStatus) return false
      if (filterDate && !r.created_at.startsWith(filterDate)) return false
      if (q) {
        const name = r.faculty?.full_name?.toLowerCase() ?? ''
        const email = r.recipient_email.toLowerCase()
        if (!name.includes(q) && !email.includes(q)) return false
      }
      return true
    })
  }, [rows, filterStatus, filterFaculty, filterDate])

  const hasMissingConfigFailure = rows.some(
    (r) => r.failure_reason && r.failure_reason.includes('Resend is not configured'),
  )

  const handleRetry = async (row: EmailNotifRow) => {
    if (!supabase || !row.assignment_id) return
    setRetryingId(row.id)
    setError(null)
    setSuccess(null)

    const { data, error: fnErr } = await supabase.functions.invoke('send-assignment-email', {
      body: { assignmentId: row.assignment_id, retry: true },
    })

    setRetryingId(null)

    if (fnErr || !data?.sent) {
      setError(data?.error || fnErr?.message || 'Retry failed.')
    } else {
      setSuccess(
        `Email accepted by Resend for ${row.recipient_email} (Message ID: ${data.providerMessageId}).`,
      )
    }
    await loadHistory()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Faculty Email History (HOD)
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Monitor Resend email delivery statuses, provider message IDs, and retry failed sends.
        </p>
      </div>

      {hasMissingConfigFailure && (
        <Alert variant="warning">
          <Info className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-semibold">Resend Configuration Required</p>
            <p className="mt-0.5">
              Configure <code className="font-mono">RESEND_API_KEY</code> and{' '}
              <code className="font-mono">RESEND_FROM_EMAIL</code> in Supabase Edge Function secrets
              and deploy <code className="font-mono">send-assignment-email</code>, then click Retry.
            </p>
          </div>
        </Alert>
      )}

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

      {/* Filters */}
      <Card>
        <CardContent className="pt-6 grid gap-3 sm:grid-cols-3">
          <Input
            placeholder="Filter by faculty name or email..."
            value={filterFaculty}
            onChange={(e) => setFilterFaculty(e.target.value)}
          />
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="h-10 rounded-lg border border-input bg-card px-3 text-sm"
          >
            <option value="all">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Processing">Processing</option>
            <option value="Sent">Sent</option>
            <option value="Failed">Failed</option>
          </select>
          <Input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Mail className="h-4 w-4 text-primary" />
            Assignment Email Logs ({filtered.length})
          </CardTitle>
          <CardDescription>
            &ldquo;Sent&rdquo; indicates Resend accepted the send request and returned a message ID.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading email history...
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No email notifications recorded yet. Assigning a faculty member triggers an email
              automatically.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="py-2.5 px-3">Recipient</th>
                    <th className="py-2.5 px-3">Assignment</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 px-3">Provider ID</th>
                    <th className="py-2.5 px-3">Attempts</th>
                    <th className="py-2.5 px-3">Failure Reason</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((row) => (
                    <tr key={row.id}>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-xs">
                          {row.faculty?.full_name ?? 'Faculty'}
                        </div>
                        <div className="text-xs text-muted-foreground">{row.recipient_email}</div>
                      </td>
                      <td className="py-2.5 px-3 text-xs">
                        {row.faculty_assignments?.subjects?.subject_code ?? '—'} ·{' '}
                        {row.faculty_assignments?.semesters?.label ?? ''} · Sec{' '}
                        {row.faculty_assignments?.sections?.name ?? ''}
                      </td>
                      <td className="py-2.5 px-3">
                        <Badge
                          variant={
                            row.email_status === 'Sent'
                              ? 'success'
                              : row.email_status === 'Failed'
                                ? 'destructive'
                                : 'warning'
                          }
                        >
                          {row.email_status}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-muted-foreground">
                        {row.provider_message_id || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-xs">{row.attempt_count}</td>
                      <td className="py-2.5 px-3 text-xs text-destructive max-w-xs truncate">
                        {row.failure_reason || '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {row.email_status === 'Failed' && row.assignment_id && (
                          <Button
                            variant="outline"
                            size="sm"
                            disabled={retryingId === row.id}
                            onClick={() => handleRetry(row)}
                          >
                            <RefreshCw
                              className={`h-3.5 w-3.5 ${
                                retryingId === row.id ? 'animate-spin' : ''
                              }`}
                            />
                            Retry
                          </Button>
                        )}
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
