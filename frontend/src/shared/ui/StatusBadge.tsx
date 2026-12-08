import type { ReactNode } from 'react'

type BadgeVariant = 'success' | 'warning' | 'danger' | 'neutral' | 'primary'

type StatusBadgeProps = {
  variant?: BadgeVariant
  size?: 'sm' | 'md'
  children: ReactNode
  className?: string
}

const variants: Record<BadgeVariant, string> = {
  success: 'bg-green-100 text-ac-success',
  warning: 'bg-amber-100 text-ac-warning',
  danger: 'bg-red-100 text-ac-danger',
  neutral: 'bg-gray-100 text-ac-muted',
  primary: 'bg-ac-secondary text-ac-text',
}

const sizes = {
  sm: 'px-3 py-1 text-xs',
  md: 'border border-current px-3 py-2 text-sm',
}

export default function StatusBadge({
  variant = 'neutral',
  size = 'sm',
  children,
  className = '',
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full font-medium
        ${sizes[size]} ${variants[variant]} ${className}`}
    >
      {children}
    </span>
  )
}
