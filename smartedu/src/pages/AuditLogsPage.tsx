import { useEffect, useState } from 'react'
import { AlertCircle, Loader2, ScrollText } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { supabase } from '@/lib/supabase'

interface AuditRow {
  id: string
  actor_role: string | null
  action: string
  entity_type: string
  entity_id: string | null
  reason: string | null
  updated_values: Record<string, unknown> | null
  created_at: string
  profiles?: { full_name: string; email: string } | null
}

export function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    const loadLogs = async () => {
      if (!supabase) {
        if (mounted) {
          setError('Supabase is not configured.')
          setLoading(false)
        }
        return
      }
      setLoading(true)
      const { data, error: fetchErr } = await supabase
        .from('audit_logs')
        .select('*, profiles(full_name, email)')
        .order('created_at', { ascending: false })
        .limit(100)

      if (!mounted) return
      if (fetchErr) setError(fetchErr.message)
      setLogs((data as AuditRow[] | null) ?? [])
      setLoading(false)
    }
    void loadLogs()
    return () => {
      mounted = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Audit Logs</h1>
        <p className="text-sm text-muted-foreground mt-1">
          HOD-only immutable activity trail for academic submissions, approvals, and user actions.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <ScrollText className="h-4 w-4 text-primary" />
            Recent Activity ({logs.length})
          </CardTitle>
          <CardDescription>Protected by RLS — accessible only to HOD.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading audit logs...
            </div>
          ) : logs.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No audit log entries recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted-foreground">
                    <th className="py-2.5 px-3">Timestamp</th>
                    <th className="py-2.5 px-3">User</th>
                    <th className="py-2.5 px-3">Role</th>
                    <th className="py-2.5 px-3">Action</th>
                    <th className="py-2.5 px-3">Entity</th>
                    <th className="py-2.5 px-3">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {logs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 px-3 text-xs text-muted-foreground whitespace-nowrap">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-xs">
                        {log.profiles?.full_name ?? log.profiles?.email ?? 'System'}
                      </td>
                      <td className="py-2.5 px-3">
                        <Badge variant="outline" className="uppercase text-[10px]">
                          {log.actor_role ?? '—'}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-xs">{log.action}</td>
                      <td className="py-2.5 px-3 text-xs">{log.entity_type}</td>
                      <td className="py-2.5 px-3 text-xs text-muted-foreground max-w-xs truncate">
                        {log.reason || (log.updated_values ? JSON.stringify(log.updated_values) : '—')}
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
