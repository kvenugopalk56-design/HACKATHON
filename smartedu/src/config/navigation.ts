import type { LucideIcon } from 'lucide-react'
import {
  AlertTriangle,
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  CheckSquare,
  ClipboardEdit,
  Database,
  FileSpreadsheet,
  GraduationCap,
  HeartHandshake,
  LayoutDashboard,
  ScrollText,
  Settings,
  ShieldCheck,
  UserCheck,
  UserCircle,
  Users,
} from 'lucide-react'
import type { UserRole } from '@/types/auth'

export interface NavItem {
  title: string
  path: string
  icon: LucideIcon
  roles: UserRole[]
  group: 'Overview' | 'Academics' | 'Analytics & Support' | 'Administration' | 'Account'
}

export const NAV_ITEMS: NavItem[] = [
  {
    title: 'HOD Dashboard',
    path: '/hod/dashboard',
    icon: LayoutDashboard,
    roles: ['hod'],
    group: 'Overview',
  },
  {
    title: 'Admin Dashboard',
    path: '/admin/dashboard',
    icon: ShieldCheck,
    roles: ['admin'],
    group: 'Overview',
  },
  {
    title: 'Faculty Dashboard',
    path: '/faculty/dashboard',
    icon: LayoutDashboard,
    roles: ['faculty'],
    group: 'Overview',
  },
  {
    title: 'Students',
    path: '/students',
    icon: GraduationCap,
    roles: ['hod', 'admin'],
    group: 'Academics',
  },
  {
    title: 'Faculty Management',
    path: '/faculty-management',
    icon: Users,
    roles: ['hod', 'admin'],
    group: 'Academics',
  },
  {
    title: 'Faculty Assignments',
    path: '/faculty-assignments',
    icon: UserCheck,
    roles: ['hod', 'admin'],
    group: 'Academics',
  },
  {
    title: 'Subjects',
    path: '/subjects',
    icon: BookOpen,
    roles: ['hod', 'admin'],
    group: 'Academics',
  },
  {
    title: 'Semesters & Years',
    path: '/semesters',
    icon: CalendarDays,
    roles: ['hod', 'admin'],
    group: 'Academics',
  },
  {
    title: 'My Assignments',
    path: '/my-assignments',
    icon: UserCheck,
    roles: ['faculty'],
    group: 'Academics',
  },
  {
    title: 'Academic Data Entry',
    path: '/academic-entry',
    icon: ClipboardEdit,
    roles: ['faculty'],
    group: 'Academics',
  },
  {
    title: 'Academic Records',
    path: '/academic-records',
    icon: BookOpen,
    roles: ['hod', 'admin', 'faculty'],
    group: 'Academics',
  },
  {
    title: 'Grading Rules',
    path: '/grading-config',
    icon: Settings,
    roles: ['hod'],
    group: 'Academics',
  },
  {
    title: 'Submission Review',
    path: '/submission-review',
    icon: CheckSquare,
    roles: ['hod'],
    group: 'Academics',
  },
  {
    title: 'Performance Analytics',
    path: '/analytics',
    icon: BarChart3,
    roles: ['hod', 'admin', 'faculty'],
    group: 'Analytics & Support',
  },
  {
    title: 'Risk Prediction',
    path: '/risk-prediction',
    icon: AlertTriangle,
    roles: ['hod', 'faculty'],
    group: 'Analytics & Support',
  },
  {
    title: 'Faculty Interventions',
    path: '/interventions',
    icon: HeartHandshake,
    roles: ['hod', 'faculty'],
    group: 'Analytics & Support',
  },
  {
    title: 'Reports',
    path: '/reports',
    icon: FileSpreadsheet,
    roles: ['hod', 'admin', 'faculty'],
    group: 'Analytics & Support',
  },
  {
    title: 'Notifications',
    path: '/notifications',
    icon: Bell,
    roles: ['hod', 'admin', 'faculty'],
    group: 'Administration',
  },
  {
    title: 'Email History',
    path: '/email-history',
    icon: Bell,
    roles: ['hod'],
    group: 'Administration',
  },
  {
    title: 'Audit Logs',
    path: '/audit-logs',
    icon: ScrollText,
    roles: ['hod'],
    group: 'Administration',
  },
  {
    title: 'Demo Data',
    path: '/demo-data',
    icon: Database,
    roles: ['hod', 'admin'],
    group: 'Administration',
  },
  {
    title: 'Settings',
    path: '/settings',
    icon: Settings,
    roles: ['hod', 'admin'],
    group: 'Administration',
  },
  {
    title: 'My Profile',
    path: '/profile',
    icon: UserCircle,
    roles: ['hod', 'admin', 'faculty'],
    group: 'Account',
  },
]

export function getDefaultRouteForRole(role: UserRole): string {
  switch (role) {
    case 'hod':
      return '/hod/dashboard'
    case 'admin':
      return '/admin/dashboard'
    case 'faculty':
      return '/faculty/dashboard'
  }
}
