import { createContext } from 'react'

export type ToastVariant = 'success' | 'error' | 'info'

export type ToastOptions = {
  message: string
  variant?: ToastVariant
  duration?: number
}

export type ToastContextValue = {
  showToast: (options: ToastOptions | string) => void
}

export const ToastContext = createContext<ToastContextValue | null>(null)
