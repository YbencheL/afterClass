import { StrictMode } from 'react'
import type { ReactNode } from 'react'
import { AuthProvider } from '../features/auth/context/AuthProvider'
import { WebSocketProvider } from '../shared/realtime/WebSocketProvider'

// Add application-wide context providers here as features need them.
function AppProviders({ children }: { children: ReactNode }) {
  return (
    <StrictMode>
      <AuthProvider>
        <WebSocketProvider>{children}</WebSocketProvider>
      </AuthProvider>
    </StrictMode>
  )
}

export default AppProviders
