import type { ReactNode } from 'react'
import { AlertCircle, CheckCircle, TriangleAlert, Info } from 'lucide-react'

type AlertVariant = 'error' | 'success' | 'warning' | 'info'

type AlertProps = {
  variant?: AlertVariant
  children: ReactNode
  className?: string
}

const variants = {
  error: {
    icon: AlertCircle,
    style:
      'border-red-200 bg-red-50 text-ac-danger dark:border-red-800/60 dark:bg-red-950/45 dark:text-red-200',
  },
  success: {
    icon: CheckCircle,
    style:
      'border-green-200 bg-green-50 text-ac-success dark:border-green-800/60 dark:bg-green-950/45 dark:text-green-200',
  },
  warning: {
    icon: TriangleAlert,
    style:
      'border-amber-200 bg-amber-50 text-ac-warning dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200',
  },
  info: {
    icon: Info,
    style: 'border-ac-border-strong bg-ac-secondary text-ac-text',
  },
}

export default function Alert({ variant = 'info', children, className = '' }: AlertProps) {
  const { icon: Icon, style } = variants[variant]

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border p-3 text-sm
        ${style} ${className}`}
    >
      <Icon size={20} className="shrink-0" aria-hidden="true" />
      <div>{children}</div>
    </div>
  )
}
