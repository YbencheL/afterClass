import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { getCurrentUser } from '../api/auth.api'
import type { LoginResponse } from '../types/auth.types'
import { AuthContext } from './AuthContext'
import type { AuthStatus } from './AuthContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setCurrentUser] = useState<LoginResponse | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')

  useEffect(() => {
    let active = true

    async function loadUser() {
      try {
        const currentUser = await getCurrentUser()

        if (!active) return

        setCurrentUser(currentUser)
        setStatus(currentUser ? 'authenticated' : 'guest')
      } catch {
        if (active) {
          setStatus('error')
        }
      }
    }

    loadUser()

    return () => {
      active = false
    }
  }, [])

  function setUser(nextUser: LoginResponse | null) {
    setCurrentUser(nextUser)
    setStatus(nextUser ? 'authenticated' : 'guest')
  }

  return <AuthContext.Provider value={{ user, status, setUser }}>{children}</AuthContext.Provider>
}
