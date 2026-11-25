import { useLocation, useNavigate } from 'react-router'
import { useState, useEffect } from 'react'
import { CheckCircle, X } from 'lucide-react'

export default function MyEventsPage() {
  const location = useLocation()
  const navigate = useNavigate()

  const [successMessage, setSuccessMessage] = useState<string>(location.state?.successMessage ?? '')

  useEffect(() => {
    if (!successMessage) return

    const timer = setTimeout(() => {
      setSuccessMessage('')
    }, 5000)

    return () => clearTimeout(timer)
  }, [successMessage])

  useEffect(() => {
    if (location.state?.successMessage) {
      navigate(location.pathname, {
        replace: true,
        state: null,
      })
    }
  }, [location, navigate])

  return (
    <main>
      {successMessage && (
        <div
          role="status"
          className="fixed top-24 right-4 z-50 flex items-center gap-3
          rounded-xl border border-green-200 bg-green-50
          p-4 text-green-700 shadow-lg"
        >
          <CheckCircle className="size-6 shrink-0" />

          <p className="text-sm">{successMessage}</p>

          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setSuccessMessage('')}
            className="cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </div>
      )}

      <h1>My Events</h1>
    </main>
  )
}
