import { StrictMode } from 'react'
import type { ReactNode } from 'react'
import { AuthProvider } from '../features/auth/context/AuthProvider'
import { WebSocketProvider } from '../shared/realtime/WebSocketProvider'
import { ThemeProvider } from '../shared/theme/ThemeProvider'
import { ToastProvider } from '../shared/ui/ToastProvider'

// Add application-wide context providers here as features need them.
function AppProviders({ children }: { children: ReactNode }) {
  return (
    <StrictMode>
      <ThemeProvider>
        <AuthProvider>
          <WebSocketProvider>
            <ToastProvider>{children}</ToastProvider>
          </WebSocketProvider>
        </AuthProvider>
      </ThemeProvider>
    </StrictMode>
  )
}

export default AppProviders
