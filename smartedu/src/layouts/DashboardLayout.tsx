import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  LogOut,
  Menu,
  Moon,
  Sun,
  UserCircle,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { COLLEGE_CONFIG } from '@/config/college'
import { NAV_ITEMS, type NavItem } from '@/config/navigation'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'

const GROUPS: NavItem['group'][] = [
  'Overview',
  'Academics',
  'Analytics & Support',
  'Administration',
  'Account',
]

interface HeaderNotification {
  id: string
  title: string | null
  subject: string
  body: string
  is_read: boolean
  related_route: string | null
  created_at: string
}

export function DashboardLayout() {
  const { user, isDevPreview, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const location = useLocation()
  const navigate = useNavigate()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState<HeaderNotification[]>([])

  const loadHeaderNotifications = useCallback(async () => {
    if (!supabase || !user || isDevPreview) return
    const { data } = await supabase
      .from('notifications')
      .select('id, title, subject, body, is_read, related_route, created_at')
      .eq('recipient_profile_id', user.id)
      .eq('channel', 'in_app')
      .order('created_at', { ascending: false })
      .limit(8)
    setNotifications((data as HeaderNotification[] | null) ?? [])
  }, [user, isDevPreview])

  useEffect(() => {
    void loadHeaderNotifications()
  }, [loadHeaderNotifications, location.pathname])

  if (!user) return null

  const unreadCount = notifications.filter((n) => !n.is_read).length

  const markAsRead = async (n: HeaderNotification) => {
    if (supabase && !n.is_read && !isDevPreview) {
      await supabase
        .from('notifications')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('id', n.id)
      setNotifications((prev) =>
        prev.map((item) => (item.id === n.id ? { ...item, is_read: true } : item)),
      )
    }
    setNotifOpen(false)
    navigate(n.related_route || '/notifications')
  }

  const markAllRead = async () => {
    if (!supabase || isDevPreview) return
    await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('recipient_profile_id', user.id)
      .eq('is_read', false)
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })))
  }

  const permittedItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role))
  const currentNav = permittedItems.find((item) => location.pathname.startsWith(item.path))

  const handleLogout = () => {
    setProfileMenuOpen(false)
    logout()
    navigate('/login', { replace: true })
  }

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-border px-5">
        <Link
          to={permittedItems[0]?.path ?? '/'}
          onClick={() => setMobileMenuOpen(false)}
          className="flex items-center gap-2.5"
        >
          <div className="h-8 w-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
            <GraduationCap className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <span className="font-semibold text-sm text-foreground block">
              {COLLEGE_CONFIG.appName}
            </span>
            <span className="text-[11px] text-muted-foreground block">
              {COLLEGE_CONFIG.collegeShortName} · {COLLEGE_CONFIG.departmentCode}
            </span>
          </div>
        </Link>

        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Sidebar Navigation">
        {GROUPS.map((group) => {
          const items = permittedItems.filter((item) => item.group === group)
          if (items.length === 0) return null

          return (
            <div key={group} className="space-y-1">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group}
              </p>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-accent text-accent-foreground'
                            : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                        )
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.title}</span>
                    </NavLink>
                  )
                })}
              </div>
            </div>
          )
        })}
      </nav>

      {/* Sidebar Footer */}
      <div className="border-t border-border p-4 text-xs text-muted-foreground space-y-1">
        <div className="flex items-center justify-between">
          <span>{COLLEGE_CONFIG.university}</span>
          <Badge variant="outline" className="text-[10px]">
            {COLLEGE_CONFIG.scheme}
          </Badge>
        </div>
        <p className="truncate">Academic Year: {COLLEGE_CONFIG.academicYear}</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col border-r border-border bg-card">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[80vw] bg-card border-r border-border h-full">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 border-b border-border bg-card/95 backdrop-blur-xs px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden shrink-0"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>

            {/* Breadcrumbs */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm min-w-0">
              <span className="text-muted-foreground hidden sm:inline">
                {COLLEGE_CONFIG.appName}
              </span>
              {currentNav && (
                <>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground hidden sm:inline shrink-0" />
                  <span className="text-muted-foreground hidden md:inline shrink-0">
                    {currentNav.group}
                  </span>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground hidden md:inline shrink-0" />
                  <span className="font-semibold text-foreground truncate">{currentNav.title}</span>
                </>
              )}
            </nav>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {isDevPreview && (
              <Badge variant="warning" className="hidden sm:inline-flex text-[10px]">
                DEV UI PREVIEW
              </Badge>
            )}
            <Badge variant="secondary" className="hidden md:inline-flex uppercase">
              {user.role}
            </Badge>

            {/* Notification Bell Dropdown */}
            <div className="relative">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Notifications"
                title="Notifications"
                className="relative"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center px-1">
                    {unreadCount}
                  </span>
                )}
              </Button>

              {notifOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setNotifOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-80 rounded-xl border border-border bg-popover p-2 shadow-lg z-50">
                    <div className="flex items-center justify-between px-2 py-1.5 border-b border-border mb-1">
                      <span className="text-xs font-semibold">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllRead}
                          className="text-[11px] text-primary hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCheck className="h-3 w-3" />
                          Mark all read
                        </button>
                      )}
                    </div>

                    {notifications.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-6">
                        No notifications yet.
                      </p>
                    ) : (
                      <div className="max-h-72 overflow-y-auto divide-y divide-border">
                        {notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => markAsRead(n)}
                            className={cn(
                              'w-full text-left px-2.5 py-2 hover:bg-secondary/60 rounded-lg transition-colors cursor-pointer',
                              !n.is_read && 'bg-accent/40',
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium truncate">
                                {n.title || n.subject}
                              </span>
                              {!n.is_read && (
                                <span className="h-2 w-2 rounded-full bg-primary shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5">
                              {n.body}
                            </p>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="border-t border-border mt-1 pt-1.5 px-2">
                      <button
                        type="button"
                        onClick={() => {
                          setNotifOpen(false)
                          navigate('/notifications')
                        }}
                        className="w-full text-center text-xs font-medium text-primary hover:underline py-1 cursor-pointer"
                      >
                        View all notifications
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </Button>

            {/* User Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-lg border border-border bg-background px-2.5 py-1.5 text-sm hover:bg-secondary transition-colors cursor-pointer"
              >
                <div className="h-6 w-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-semibold uppercase">
                  {user.fullName.charAt(0)}
                </div>
                <span className="hidden sm:inline font-medium max-w-[120px] truncate">
                  {user.fullName}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </button>

              {profileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setProfileMenuOpen(false)}
                    aria-hidden="true"
                  />
                  <div className="absolute right-0 mt-2 w-56 rounded-xl border border-border bg-popover p-1.5 shadow-lg z-50">
                    <div className="px-3 py-2 border-b border-border mb-1">
                      <p className="text-sm font-medium text-foreground truncate">
                        {user.fullName}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      <p className="text-[11px] text-primary uppercase font-semibold mt-1">
                        {user.role} · {COLLEGE_CONFIG.departmentCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false)
                        navigate('/profile')
                      }}
                      className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-secondary cursor-pointer"
                    >
                      <UserCircle className="h-4 w-4" />
                      My Profile
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-destructive hover:bg-destructive/10 cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
