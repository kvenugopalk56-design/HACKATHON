export type UserRole = 'hod' | 'admin' | 'faculty'

export interface UserProfile {
  id: string
  email: string
  fullName: string
  role: UserRole
  department: string
  designation?: string
  facultyId?: string
}

export interface AuthState {
  user: UserProfile | null
  isAuthenticated: boolean
  isLoading: boolean
}
