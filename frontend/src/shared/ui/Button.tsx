import type { ButtonHTMLAttributes } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'outline'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
}

const variants: Record<ButtonVariant, string> = {
  primary:
    'border border-[#cbbced] bg-linear-to-r from-[#e5ddf8] to-[#d6c9f4] text-[#341d66] shadow-xs hover:from-[#dad0f5] hover:to-[#cbb8ee]',
  secondary: 'bg-zinc-100 text-ac-text border border-zinc-200 hover:bg-zinc-200/80',
  danger: 'bg-ac-danger text-white shadow-xs hover:bg-red-700',
  outline:
    'border border-[#d6cbed] bg-white/90 text-[#3e2970] shadow-xs hover:border-[#b7a5e4] hover:bg-[#f4f1fc]',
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
        focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600
        disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100
        ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  )
}
