import { createContext } from 'react'
import type { LoginResponse } from '../types/auth.types'

export type AuthStatus = 'loading' | 'authenticated' | 'guest' | 'error'

export interface AuthContextType {
  user: LoginResponse | null
  status: AuthStatus
  setUser: (user: LoginResponse | null) => void
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)
