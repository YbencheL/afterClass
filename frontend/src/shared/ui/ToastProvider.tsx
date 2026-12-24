import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { AlertCircle, CheckCircle, Info, X } from 'lucide-react'
import { ToastContext, type ToastOptions, type ToastVariant } from './ToastContext'

type ToastItem = {
  id: number
  message: string
  variant: ToastVariant
}

const variantStyles: Record<ToastVariant, { wrapper: string; icon: typeof Info }> = {
  success: {
    wrapper:
      'border-green-200 bg-green-50 text-ac-success dark:border-green-800/60 dark:bg-green-950/85 dark:text-green-200',
    icon: CheckCircle,
  },
  error: {
    wrapper:
      'border-red-200 bg-red-50 text-ac-danger dark:border-red-800/60 dark:bg-red-950/85 dark:text-red-200',
    icon: AlertCircle,
  },
  info: {
    wrapper: 'border-ac-border-strong bg-ac-surface-elevated text-ac-text',
    icon: Info,
  },
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const nextIdRef = useRef(1)
  const timersRef = useRef<Map<number, number>>(new Map())

  const dismissToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id)
    if (timer !== undefined) {
      window.clearTimeout(timer)
      timersRef.current.delete(id)
    }
    setToasts((previous) => previous.filter((toast) => toast.id !== id))
  }, [])

  const showToast = useCallback(
    (options: ToastOptions | string) => {
      const normalized = typeof options === 'string' ? { message: options } : options
      const id = nextIdRef.current++
      const variant = normalized.variant ?? 'info'
      const duration = normalized.duration ?? 4500

      setToasts((previous) => [...previous.slice(-3), { id, message: normalized.message, variant }])

      const timer = window.setTimeout(() => {
        dismissToast(id)
      }, duration)
      timersRef.current.set(id, timer)
    },
    [dismissToast],
  )

  useEffect(() => {
    const timers = timersRef.current
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer))
      timers.clear()
    }
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-20 right-4 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2"
      >
        {toasts.map((toast) => {
          const { wrapper, icon: Icon } = variantStyles[toast.variant]
          return (
            <div
              key={toast.id}
              role={toast.variant === 'error' ? 'alert' : 'status'}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 text-sm shadow-lg ${wrapper}`}
            >
              <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
              <p className="min-w-0 flex-1 break-words font-medium">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="cursor-pointer rounded-full p-0.5 opacity-70 transition-opacity hover:opacity-100"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}
