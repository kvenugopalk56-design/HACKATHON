import { useNavigate } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { getDefaultRouteForRole } from '@/config/navigation'
import { useAuth } from '@/context/AuthContext'

export function AccessDeniedPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Card className="max-w-md w-full border-destructive/30">
        <CardHeader className="text-center space-y-2">
          <div className="mx-auto h-12 w-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <CardTitle className="text-xl">Access Denied</CardTitle>
          <CardDescription>
            Your current role (<span className="uppercase font-semibold">{user?.role ?? 'unknown'}</span>) does not have permission to view this page or access its underlying records.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center">
          <Button
            onClick={() =>
              navigate(user ? getDefaultRouteForRole(user.role) : '/login', { replace: true })
            }
          >
            Return to My Dashboard
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
