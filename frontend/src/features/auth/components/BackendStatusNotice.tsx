import { useEffect, useState } from 'react'
import { getBackendConnectionWarning } from '../../../shared/api/apiConfig'
import Alert from '../../../shared/ui/Alert'
import type { AuthStatus } from '../context/AuthContext'

export default function BackendStatusNotice({
  status,
  hasError,
}: {
  status: AuthStatus
  hasError: boolean
}) {
  const [slowLoading, setSlowLoading] = useState(false)

  useEffect(() => {
    if (status !== 'loading') return

    const timer = window.setTimeout(() => {
      setSlowLoading(true)
    }, 2000)

    return () => window.clearTimeout(timer)
  }, [status])

  if (hasError) return null

  if (status === 'loading' && slowLoading) {
    return (
      <Alert variant="info" className="mt-4 w-full">
        Connecting to the backend server (free hosting may take 30–60s to wake up)...
      </Alert>
    )
  }

  if (status === 'error') {
    return (
      <Alert variant="warning" className="mt-4 w-full">
        {getBackendConnectionWarning()}
      </Alert>
    )
  }

  return null
}
