import { StrictMode } from 'react'
import type { ReactNode } from 'react'
import { AuthProvider } from '../features/auth/context/AuthProvider'

// Add application-wide context providers here as features need them.
function AppProviders({ children }: { children: ReactNode }) {
  return (
    <StrictMode>
      <AuthProvider>{children}</AuthProvider>
    </StrictMode>
  )
}

export default AppProviders
