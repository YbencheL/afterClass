import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

type EmptyStateProps = {
  title?: string
  message?: string
  icon?: LucideIcon
  children?: ReactNode
  className?: string
}

export default function EmptyState({
  title,
  message,
  icon: Icon,
  children,
  className = 'py-10',
}: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center
        gap-3 text-center ${className}`}
    >
      {Icon && <Icon size={36} className="text-ac-primary" aria-hidden="true" />}

      {title && <h3 className="text-lg font-medium text-ac-text">{title}</h3>}

      {message && <p className="text-ac-muted">{message}</p>}

      {children}
    </div>
  )
}
