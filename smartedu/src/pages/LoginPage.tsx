import React, { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  Moon,
  Sun,
  X,
} from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { COLLEGE_CONFIG } from '@/config/college'
import { getDefaultRouteForRole } from '@/config/navigation'
import { useAuth } from '@/context/AuthContext'
import { useTheme } from '@/context/ThemeContext'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginPage() {
  const navigate = useNavigate()
  const {
    user,
    isAuthenticated,
    login,
    enterDevPreview,
    sendPasswordReset,
    isLoading,
    isBackendConnected,
  } = useAuth()
  const { theme, toggleTheme } = useTheme()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Forgot password modal state
  const [forgotOpen, setForgotOpen] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetError, setResetError] = useState<string | null>(null)
  const [resetMessage, setResetMessage] = useState<string | null>(null)
  const [resetSubmitting, setResetSubmitting] = useState(false)

  if (isAuthenticated && user) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    const trimmedEmail = email.trim()
    if (!trimmedEmail) {
      setError('Please enter your institutional email address.')
      return
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Please enter a valid email address (e.g., faculty@rymec.edu.in).')
      return
    }
    if (!password) {
      setError('Please enter your password.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    const result = await login(trimmedEmail, password)

    if (!result.success || !result.user) {
      setError(result.error || 'Unable to sign in. Please check your credentials.')
      return
    }

    navigate(getDefaultRouteForRole(result.user.role), { replace: true })
  }

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setResetError(null)
    setResetMessage(null)

    const trimmed = resetEmail.trim()
    if (!trimmed || !EMAIL_REGEX.test(trimmed)) {
      setResetError('Please enter a valid registered email address.')
      return
    }

    setResetSubmitting(true)
    const res = await sendPasswordReset(trimmed)
    setResetSubmitting(false)

    if (res.success) {
      setResetMessage(res.message)
    } else {
      setResetError(res.message)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      {/* Top Bar */}
      <header className="w-full max-w-6xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shadow-xs">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <span className="font-semibold text-base tracking-tight text-foreground">
              {COLLEGE_CONFIG.appName}
            </span>
            <p className="text-xs text-muted-foreground hidden sm:block">
              {COLLEGE_CONFIG.collegeShortName} · {COLLEGE_CONFIG.departmentCode}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          aria-label="Toggle color theme"
          title={theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'}
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </Button>
      </header>

      {/* Main Content */}
      <main className="w-full max-w-md mx-auto my-8 space-y-5">
        <div className="text-center space-y-1.5">
          <Badge variant="outline" className="mb-1">
            {COLLEGE_CONFIG.university} · {COLLEGE_CONFIG.scheme}
          </Badge>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Sign in to {COLLEGE_CONFIG.appName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Academic Performance Analytics & Risk Prediction
          </p>
        </div>

        <Card className="shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-base">Institutional Portal</CardTitle>
            <CardDescription>
              Roles are enforced server-side. Sign in with your assigned Supabase credentials.
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {!isBackendConnected && (
                <Alert variant="warning">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs">
                    <p className="font-semibold">Supabase Environment Not Configured</p>
                    <p>
                      Create <code className="font-mono">.env.local</code> in{' '}
                      <code className="font-mono">c:\PROJECTS\smartedu</code> with{' '}
                      <code className="font-mono">VITE_SUPABASE_URL</code> and{' '}
                      <code className="font-mono">VITE_SUPABASE_ANON_KEY</code>, then restart the
                      dev server.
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

              <div className="space-y-1.5">
                <Label htmlFor="email">Official Email</Label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@rymec.edu.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                    disabled={isLoading || !isBackendConnected}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <button
                    type="button"
                    onClick={() => {
                      setResetEmail(email)
                      setResetError(null)
                      setResetMessage(null)
                      setForgotOpen(true)
                    }}
                    className="text-xs font-medium text-primary hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9 pr-10"
                    disabled={isLoading || !isBackendConnected}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-2.5 p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading || !isBackendConnected}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </Button>

              {import.meta.env.DEV && (
                <div className="pt-3 border-t border-border space-y-2">
                  <p className="text-[11px] font-medium text-muted-foreground text-center">
                    Local Dev UI Preview (Skip Login)
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {(['hod', 'admin', 'faculty'] as const).map((r) => (
                      <Button
                        key={r}
                        type="button"
                        variant="outline"
                        size="sm"
                        className="uppercase text-xs"
                        onClick={() => {
                          enterDevPreview(r)
                          navigate(getDefaultRouteForRole(r), { replace: true })
                        }}
                      >
                        {r}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Public registration is disabled. Contact HOD or Department Admin for account
          provisioning.
        </p>
      </main>

      {/* Footer */}
      <footer className="w-full max-w-6xl mx-auto text-center text-xs text-muted-foreground">
        {COLLEGE_CONFIG.collegeName} · Department of {COLLEGE_CONFIG.department} · Academic Year{' '}
        {COLLEGE_CONFIG.academicYear}
      </footer>

      {/* Forgot Password Modal */}
      {forgotOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-title"
        >
          <Card className="w-full max-w-md shadow-lg">
            <CardHeader className="flex flex-row items-start justify-between space-y-0">
              <div className="space-y-1">
                <CardTitle id="forgot-title" className="text-base">
                  Reset Password
                </CardTitle>
                <CardDescription>
                  Enter your official email to receive password recovery instructions.
                </CardDescription>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setForgotOpen(false)}
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </Button>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                {resetError && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{resetError}</span>
                  </Alert>
                )}
                {resetMessage && (
                  <Alert variant="info">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{resetMessage}</span>
                  </Alert>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="reset-email">Registered Email</Label>
                  <Input
                    id="reset-email"
                    type="email"
                    placeholder="name@rymec.edu.in"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button type="button" variant="outline" onClick={() => setForgotOpen(false)}>
                    Close
                  </Button>
                  <Button type="submit" disabled={resetSubmitting || !isBackendConnected}>
                    {resetSubmitting ? 'Sending...' : 'Send Reset Link'}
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
