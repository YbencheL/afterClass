import type { ComponentPropsWithRef } from 'react'

type InputProps = ComponentPropsWithRef<'input'> & {
  invalid?: boolean
}

export default function Input({ invalid = false, className = '', ...props }: InputProps) {
  return (
    <input
      {...props}
      aria-invalid={invalid || props['aria-invalid']}
      className={`w-full rounded-xl border bg-ac-surface px-4 py-3
        text-ac-text outline-none transition-colors
        disabled:cursor-not-allowed disabled:opacity-50
        ${
          invalid
            ? 'border-ac-danger focus:border-ac-danger'
            : 'border-ac-border focus:border-ac-primary'
        } ${className}`}
    />
  )
}
