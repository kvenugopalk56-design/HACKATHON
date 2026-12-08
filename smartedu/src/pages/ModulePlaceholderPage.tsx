import { Info } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { COLLEGE_CONFIG } from '@/config/college'
import { useAuth } from '@/context/AuthContext'

interface ModulePlaceholderPageProps {
  title: string
  description: string
  plannedPhase: string
}

export function ModulePlaceholderPage({
  title,
  description,
  plannedPhase,
}: ModulePlaceholderPageProps) {
  const { user, isBackendConnected } = useAuth()

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
          <p className="text-sm text-muted-foreground mt-1">{description}</p>
        </div>
        <Badge variant="outline" className="self-start sm:self-auto">
          {plannedPhase}
        </Badge>
      </div>

      <Alert variant="info">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <div>
          <p className="font-medium">
            {isBackendConnected ? 'Supabase Connected' : 'Supabase Configuration Pending'}
          </p>
          <p className="text-xs mt-0.5 opacity-90">
            No academic data is fabricated. This module&apos;s interactive workflow will be built
            in {plannedPhase}.
          </p>
        </div>
      </Alert>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Institution</CardDescription>
            <CardTitle className="text-base">{COLLEGE_CONFIG.collegeShortName}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {COLLEGE_CONFIG.department}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>University & Scheme</CardDescription>
            <CardTitle className="text-base">
              {COLLEGE_CONFIG.university} · {COLLEGE_CONFIG.scheme}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Sections: {COLLEGE_CONFIG.sections.join(', ')} · Semesters 1–8
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Signed-in Role</CardDescription>
            <CardTitle className="text-base uppercase">{user?.role ?? '—'}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground truncate">
            {user?.email ?? 'Not signed in'}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
