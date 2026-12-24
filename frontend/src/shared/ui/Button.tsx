import type { ButtonHTMLAttributes } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'outline'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
}

const variants: Record<ButtonVariant, string> = {
  primary:
    'border border-ac-border-strong bg-linear-to-r from-ac-secondary to-ac-primary/70 text-ac-text-strong shadow-xs hover:from-ac-secondary-hover hover:to-ac-primary-hover',
  secondary: 'bg-ac-surface border border-ac-border text-ac-text hover:bg-ac-hover',
  danger: 'bg-red-600 text-white shadow-xs hover:bg-red-700',
  outline:
    'border border-ac-border-strong bg-ac-surface-elevated/90 text-ac-text-strong shadow-xs hover:border-ac-primary-strong hover:bg-ac-hover',
}

export default function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-all duration-200 active:scale-[0.98]
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong
        disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100
        ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  )
}
