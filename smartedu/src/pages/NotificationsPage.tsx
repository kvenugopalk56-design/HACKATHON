import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Bell,
  CheckCheck,
  Loader2,
  Trash2,
} from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'

interface NotificationRow {
  id: string
  title: string | null
  subject: string
  body: string
  notification_type: string
  related_route: string | null
  is_read: boolean
  created_at: string
}

export function NotificationsPage() {
  const { user, isDevPreview } = useAuth()
  const navigate = useNavigate()

  const [items, setItems] = useState<NotificationRow[]>([])
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadNotifications = useCallback(async () => {
    if (!supabase || !user || isDevPreview) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)

    const { data, error: fetchErr } = await supabase
      .from('notifications')
      .select('id, title, subject, body, notification_type, related_route, is_read, created_at')
      .eq('recipient_profile_id', user.id)
      .eq('channel', 'in_app')
      .order('created_at', { ascending: false })

    if (fetchErr) setError(fetchErr.message)
    setItems((data as NotificationRow[] | null) ?? [])
    setLoading(false)
  }, [user, isDevPreview])

  useEffect(() => {
    void loadNotifications()
  }, [loadNotifications])

  const markRead = async (id: string, route?: string | null) => {
    if (supabase && !isDevPreview) {
      await supabase
        .from('notifications')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('id', id)
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)))
    }
    if (route) navigate(route)
  }

  const markAllRead = async () => {
    if (!supabase || !user || isDevPreview) return
    await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('recipient_profile_id', user.id)
      .eq('is_read', false)
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })))
  }

  const deleteNotification = async (id: string) => {
    if (!supabase || isDevPreview) return
    await supabase.from('notifications').delete().eq('id', id)
    setItems((prev) => prev.filter((n) => n.id !== id))
  }

  const visibleItems = filter === 'unread' ? items.filter((i) => !i.is_read) : items
  const unreadCount = items.filter((i) => !i.is_read).length

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Notifications</h1>
          <p className="text-sm text-muted-foreground mt-1">
            In-app alerts for teaching assignments, submission reviews, and student interventions.
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            size="sm"
            variant={filter === 'all' ? 'default' : 'outline'}
            onClick={() => setFilter('all')}
          >
            All ({items.length})
          </Button>
          <Button
            size="sm"
            variant={filter === 'unread' ? 'default' : 'outline'}
            onClick={() => setFilter('unread')}
          >
            Unread ({unreadCount})
          </Button>
          {unreadCount > 0 && (
            <Button size="sm" variant="outline" onClick={markAllRead}>
              <CheckCheck className="h-4 w-4" />
              Mark All Read
            </Button>
          )}
        </div>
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
            <Bell className="h-4 w-4 text-primary" />
            Your Notifications
          </CardTitle>
          <CardDescription>
            Click any notification to open its related page.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground py-8">
              <Loader2 className="h-4 w-4 animate-spin" />
              Loading notifications...
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              No notifications to display.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {visibleItems.map((n) => (
                <div
                  key={n.id}
                  className={`py-3 px-3 flex items-start justify-between gap-4 rounded-lg ${
                    !n.is_read ? 'bg-accent/30' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => markRead(n.id, n.related_route)}
                    className="text-left flex-1 space-y-1 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-foreground">
                        {n.title || n.subject}
                      </span>
                      <Badge variant="outline" className="text-[10px] uppercase">
                        {n.notification_type}
                      </Badge>
                      {!n.is_read && <Badge variant="default">New</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">{n.body}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(n.created_at).toLocaleString()}
                    </p>
                  </button>

                  <Button
                    variant="ghost"
                    size="icon"
                    title="Delete notification"
                    onClick={() => deleteNotification(n.id)}
                  >
                    <Trash2 className="h-4 w-4 text-muted-foreground hover:text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
