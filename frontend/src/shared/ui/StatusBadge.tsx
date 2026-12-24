import type { ReactNode } from 'react'

type BadgeVariant = 'success' | 'warning' | 'danger' | 'neutral' | 'primary'

type StatusBadgeProps = {
  variant?: BadgeVariant
  size?: 'sm' | 'md'
  children: ReactNode
  className?: string
}

const variants: Record<BadgeVariant, string> = {
  success: 'bg-green-100 text-ac-success dark:bg-green-950/55 dark:text-green-300',
  warning: 'bg-amber-100 text-ac-warning dark:bg-amber-950/55 dark:text-amber-300',
  danger: 'bg-red-100 text-ac-danger dark:bg-red-950/55 dark:text-red-300',
  neutral: 'bg-ac-hover text-ac-muted',
  primary: 'bg-ac-secondary text-ac-text-strong',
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
