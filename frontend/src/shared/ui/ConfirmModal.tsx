import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, X } from 'lucide-react'
import Button from './Button'
import LoadingSpinner from './LoadingSpinner'

type ConfirmModalProps = {
  isOpen: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'danger' | 'primary'
  isLoading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmModal({
  isOpen,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  isLoading = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen && !dialog.open) {
      dialog.showModal()
    } else if (!isOpen && dialog.open) {
      dialog.close()
    }
  }, [isOpen])

  if (!isOpen) return null

  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-modal-title"
      aria-describedby="confirm-modal-description"
      onCancel={(event) => {
        event.preventDefault()
        if (!isLoading) onCancel()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isLoading) onCancel()
      }}
      className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border border-ac-border bg-ac-surface-elevated p-0 text-ac-text shadow-xl backdrop:bg-ac-overlay backdrop:backdrop-blur-sm"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`grid size-10 shrink-0 place-items-center rounded-full ${
                variant === 'danger'
                  ? 'bg-red-100 text-ac-danger dark:bg-red-950/55 dark:text-red-300'
                  : 'bg-ac-secondary text-ac-primary-strong'
              }`}
            >
              <AlertTriangle size={20} aria-hidden="true" />
            </div>
            <h2 id="confirm-modal-title" className="text-lg font-semibold text-ac-text-strong">
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            aria-label="Close confirmation dialog"
            className="cursor-pointer rounded-full p-1.5 text-ac-muted transition-colors hover:bg-ac-hover hover:text-ac-text-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <p id="confirm-modal-description" className="mt-4 text-sm leading-relaxed text-ac-muted">
          {message}
        </p>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={onCancel} disabled={isLoading}>
            {cancelLabel}
          </Button>
          <Button variant={variant} onClick={onConfirm} disabled={isLoading}>
            {isLoading && <LoadingSpinner size={16} />}
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>,
    document.body,
  )
}
