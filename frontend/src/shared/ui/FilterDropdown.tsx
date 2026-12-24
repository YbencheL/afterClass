import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, type LucideIcon } from 'lucide-react'

export type FilterDropdownOption = {
  value: string
  label: string
}

type FilterDropdownProps = {
  value: string
  options: FilterDropdownOption[]
  onChange: (value: string) => void
  icon?: LucideIcon
  ariaLabel: string
  align?: 'left' | 'right'
  className?: string
  buttonClassName?: string
}

export default function FilterDropdown({
  value,
  options,
  onChange,
  icon: Icon,
  ariaLabel,
  align = 'left',
  className = '',
  buttonClassName = '',
}: FilterDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const listboxId = useId()

  const selectedOption = options.find((option) => option.value === value) ?? options[0]

  useEffect(() => {
    if (!isOpen) return

    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        onClick={() => setIsOpen((previous) => !previous)}
        className={`flex w-full cursor-pointer items-center gap-2 rounded-full border border-ac-border bg-ac-surface-elevated/90 py-2.5 pr-3.5 pl-3.5 text-left text-sm text-ac-text shadow-sm transition-colors hover:bg-ac-surface-elevated focus-visible:outline-2 focus-visible:outline-ac-primary-strong ${buttonClassName}`}
      >
        {Icon && <Icon aria-hidden="true" className="size-4 shrink-0 text-ac-muted" />}
        <span className="min-w-0 flex-1 truncate">{selectedOption?.label}</span>
        <ChevronDown
          aria-hidden="true"
          className={`size-4 shrink-0 text-ac-muted transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className={`custom-scrollbar absolute top-full z-40 mt-2 max-h-64 min-w-full w-max overflow-y-auto rounded-2xl border border-ac-border bg-ac-surface-elevated/95 p-1.5 shadow-lg backdrop-blur-md ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((option) => {
            const isSelected = option.value === value
            return (
              <li key={option.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(option.value)
                    setIsOpen(false)
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                    isSelected
                      ? 'bg-ac-secondary font-medium text-ac-text-strong'
                      : 'text-ac-text hover:bg-ac-hover'
                  }`}
                >
                  <span className="whitespace-nowrap">{option.label}</span>
                  {isSelected && <Check className="size-4 shrink-0 text-ac-primary-strong" aria-hidden="true" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
