import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Flag, X } from 'lucide-react'
import { submitReport, type ReportTargetType } from '../api/features.api'
import Alert from '../../../shared/ui/Alert'
import { useToast } from '../../../shared/ui/useToast'

const REASONS = [
  'Spam or misleading',
  'Harassment or inappropriate behavior',
  'Unsafe or rule-breaking event',
  'Fake account or impersonation',
  'Other',
]

type ReportModalProps = {
  isOpen: boolean
  targetType: ReportTargetType
  targetId: string
  targetLabel?: string
  onClose: () => void
}

export default function ReportModal({
  isOpen,
  targetType,
  targetId,
  targetLabel,
  onClose,
}: ReportModalProps) {
  if (!isOpen) return null
  return (
    <ReportModalContent
      key={`${targetType}-${targetId}`}
      targetType={targetType}
      targetId={targetId}
      targetLabel={targetLabel}
      onClose={onClose}
    />
  )
}

function ReportModalContent({
  targetType,
  targetId,
  targetLabel,
  onClose,
}: Omit<ReportModalProps, 'isOpen'>) {
  const { showToast } = useToast()
  const [reason, setReason] = useState(REASONS[0])
  const [details, setDetails] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isSubmitting) onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [isSubmitting, onClose])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (isSubmitting) return
    setIsSubmitting(true)
    setError('')

    try {
      await submitReport({
        target_type: targetType,
        target_id: targetId,
        reason,
        details: details.trim() || undefined,
      })
      showToast({ message: 'Report submitted for review.', variant: 'success' })
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit report.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ac-overlay p-4 backdrop-blur-sm"
      onClick={() => {
        if (!isSubmitting) onClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Submit report"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl border-4 border-ac-surface-elevated bg-ac-background p-6 text-ac-text shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flag size={18} className="text-ac-danger" />
            <h2 className="text-xl font-medium text-ac-text-strong">
              Report {targetType.replace('_', ' ')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close report dialog"
            className="cursor-pointer rounded-full p-1.5 text-ac-muted hover:bg-ac-hover hover:text-ac-text-strong"
          >
            <X size={20} />
          </button>
        </div>

        {targetLabel && (
          <p className="mb-4 truncate rounded-xl border border-ac-border bg-ac-surface-elevated px-3 py-2 text-xs text-ac-muted">
            {targetLabel}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="report-reason" className="block text-sm font-medium text-ac-text-strong">
              Reason
            </label>
            <select
              id="report-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-ac-border bg-ac-input px-3 py-2.5 text-sm text-ac-text outline-none focus:border-ac-primary-strong"
            >
              {REASONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="report-details" className="block text-sm font-medium text-ac-text-strong">
              Additional details (optional)
            </label>
            <textarea
              id="report-details"
              rows={3}
              maxLength={1000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Share any context that helps moderators review this..."
              className="w-full resize-none rounded-xl border border-ac-border bg-ac-input px-3 py-2.5 text-sm text-ac-text placeholder:text-ac-muted outline-none focus:border-ac-primary-strong"
            />
          </div>

          {error && <Alert variant="error">{error}</Alert>}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="cursor-pointer rounded-xl border border-ac-border bg-ac-surface-elevated px-4 py-2 text-sm text-ac-text hover:bg-ac-hover"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer rounded-xl bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-60"
            >
              {isSubmitting ? 'Submitting...' : 'Submit report'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
