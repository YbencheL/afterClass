import type { ButtonHTMLAttributes } from 'react'

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  variant?: 'default' | 'danger'
}

export default function IconButton({
  label,
  variant = 'default',
  title = label,
  className = '',
  type = 'button',
  children,
  ...props
}: IconButtonProps) {
  return (
    <button
      {...props}
      type={type}
      aria-label={label}
      title={title}
      className={`inline-flex size-9 cursor-pointer items-center justify-center rounded-full transition-colors
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong
        disabled:cursor-not-allowed disabled:opacity-50
        ${
          variant === 'danger'
            ? 'text-ac-danger hover:bg-red-100 dark:hover:bg-red-950/55'
            : 'text-ac-text hover:bg-ac-secondary'
        } ${className}`}
    >
      {children}
    </button>
  )
}
