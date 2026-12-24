import type { ComponentPropsWithRef } from 'react'

type SelectProps = ComponentPropsWithRef<'select'> & {
  invalid?: boolean
}

export default function Select({
  invalid = false,
  className = '',
  children,
  ...props
}: SelectProps) {
  return (
    <select
      {...props}
      aria-invalid={invalid || props['aria-invalid']}
      className={`w-full rounded-xl border bg-ac-input px-4 py-3
        text-ac-text outline-none transition-colors
        disabled:cursor-not-allowed disabled:opacity-50
        ${
          invalid
            ? 'border-ac-danger focus:border-ac-danger'
            : 'border-ac-border focus:border-ac-primary-strong'
        } ${className}`}
    >
      {children}
    </select>
  )
}
