import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, Share2, X } from 'lucide-react'
import { getEventShareQr } from '../api/features.api'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import { useToast } from '../../../shared/ui/useToast'

type ShareEventModalProps = {
  isOpen: boolean
  eventId: string
  title: string
  onClose: () => void
}

export default function ShareEventModal({ isOpen, eventId, title, onClose }: ShareEventModalProps) {
  if (!isOpen) return null
  return <ShareEventContent key={eventId} eventId={eventId} title={title} onClose={onClose} />
}

function ShareEventContent({
  eventId,
  title,
  onClose,
}: Omit<ShareEventModalProps, 'isOpen'>) {
  const { showToast } = useToast()
  const [qrCode, setQrCode] = useState('')
  const [shareUrl, setShareUrl] = useState(() =>
    typeof window !== 'undefined' ? `${window.location.origin}/events/${eventId}` : '',
  )
  const [isLoading, setIsLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const data = await getEventShareQr(eventId, controller.signal)
        if (!controller.signal.aborted) {
          setQrCode(data.qr_code)
          setShareUrl(data.url)
        }
      } catch {
        // Keep fallback URL copied from window.location.
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    void load()
    return () => controller.abort()
  }, [eventId])

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopied(true)
      showToast({ message: 'Event link copied!', variant: 'success' })
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      showToast({ message: 'Could not copy link.', variant: 'error' })
    }
  }

  async function handleNativeShare() {
    if (typeof navigator.share !== 'function') {
      await handleCopy()
      return
    }
    try {
      await navigator.share({ title, text: `Join "${title}" on AfterClass!`, url: shareUrl })
    } catch {
      // User dismissed share sheet.
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Share event"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl border-4 border-white bg-[#f2eefb] p-6 text-[#2d263d] shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-xl font-medium">Share event</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="cursor-pointer rounded-full p-1.5 text-[#68687c] hover:bg-[#e3dcf7]"
          >
            <X size={20} />
          </button>
        </div>

        <p className="mb-4 truncate text-sm text-[#5c5a66]">{title}</p>

        <div className="mx-auto mb-4 flex size-52 items-center justify-center rounded-2xl border border-[#dfd8f0] bg-white p-3 shadow-xs">
          {isLoading ? (
            <LoadingSpinner size={30} className="text-[#908AE0]" />
          ) : qrCode ? (
            <img src={qrCode} alt={`QR code to share ${title}`} className="size-full object-contain" />
          ) : (
            <span className="text-center text-xs text-[#68687c]">QR unavailable</span>
          )}
        </div>

        <div className="flex items-center gap-2 rounded-2xl border border-[#dcd4ef] bg-white p-1.5">
          <input
            type="text"
            readOnly
            value={shareUrl}
            aria-label="Event share link"
            className="min-w-0 flex-1 bg-transparent px-2 text-xs text-[#443d54] outline-none"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#908AE0] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#7d76d6]"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
          <button
            type="button"
            onClick={handleNativeShare}
            className="mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-[#cfc2ee] bg-white px-4 py-2.5 text-sm font-medium text-[#442477] transition-colors hover:bg-[#ece7fa]"
          >
            <Share2 size={16} />
            Share via device
          </button>
        )}
      </div>
    </div>,
    document.body,
  )
}
