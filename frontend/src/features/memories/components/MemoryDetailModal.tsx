import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import {
  ArrowRight,
  CalendarDays,
  Camera,
  ChevronLeft,
  ChevronRight,
  Expand,
  Flag,
  Heart,
  MapPin,
  MessageCircle,
  Send,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import {
  addMemoryComment,
  deleteMemoryPhoto,
  getMemoryDetails,
  toggleMemoryHeart,
  uploadMemoryPhoto,
} from '../api/memories.api'
import type { MemoryDetail, MemoryEvent } from '../types/memory.types'
import { createRating } from '../../events/api/events.api'
import StarRating from '../../events/components/StarRating'
import { useAuth } from '../../auth/hooks/useAuth'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import Alert from '../../../shared/ui/Alert'
import Input from '../../../shared/ui/Input'
import Textarea from '../../../shared/ui/Textarea'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import { useToast } from '../../../shared/ui/useToast'
import ReportModal from '../../events/components/ReportModal'

type MemoryDetailModalProps = {
  memory: MemoryEvent | null
  initialFocus?: 'photos' | 'rate' | 'comments'
  initialPhotoId?: string
  onClose: () => void
  onMemoryUpdated: () => void
}

export default function MemoryDetailModal({
  memory,
  initialFocus = 'comments',
  initialPhotoId,
  onClose,
  onMemoryUpdated,
}: MemoryDetailModalProps) {
  if (!memory) return null

  return (
    <MemoryDetailContent
      key={`${memory.id}-${initialFocus}-${initialPhotoId ?? ''}`}
      eventId={memory.id}
      initialFocus={initialFocus}
      initialPhotoId={initialPhotoId}
      onClose={onClose}
      onMemoryUpdated={onMemoryUpdated}
    />
  )
}

function MemoryDetailContent({
  eventId,
  initialFocus,
  initialPhotoId,
  onClose,
  onMemoryUpdated,
}: {
  eventId: string
  initialFocus: 'photos' | 'rate' | 'comments'
  initialPhotoId?: string
  onClose: () => void
  onMemoryUpdated: () => void
}) {
  const { user } = useAuth()
  const { showToast } = useToast()

  const [detail, setDetail] = useState<MemoryDetail | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)

  // Photo upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [filePreview, setFilePreview] = useState<string | null>(null)
  const [caption, setCaption] = useState('')
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false)
  const [photoError, setPhotoError] = useState('')
  const [deletingPhotoId, setDeletingPhotoId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Rating state
  const [score, setScore] = useState(0)
  const [reviewText, setReviewText] = useState('')
  const [isSubmittingRating, setIsSubmittingRating] = useState(false)
  const [ratingError, setRatingError] = useState('')

  // Reactions state
  const [isTogglingHeart, setIsTogglingHeart] = useState(false)
  const [commentText, setCommentText] = useState('')
  const [isPostingComment, setIsPostingComment] = useState(false)
  const [commentError, setCommentError] = useState('')
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null)
  const [reportComment, setReportComment] = useState<{ id: string; content: string } | null>(null)
  const appliedInitialPhotoRef = useRef(false)

  const photosCount = detail?.photos.length ?? 0

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    function handleKeyDown(e: KeyboardEvent) {
      if (lightboxIndex !== null && photosCount > 0) {
        if (e.key === 'Escape') {
          setLightboxIndex(null)
          return
        }
        if (e.key === 'ArrowLeft') {
          setLightboxIndex((prev) =>
            prev === null ? null : (prev - 1 + photosCount) % photosCount,
          )
          return
        }
        if (e.key === 'ArrowRight') {
          setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % photosCount))
          return
        }
      }
      if (e.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose, lightboxIndex, photosCount])

  useEffect(() => {
    if (!filePreview) return
    return () => URL.revokeObjectURL(filePreview)
  }, [filePreview])

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const data = await getMemoryDetails(eventId, controller.signal)
        if (!controller.signal.aborted) {
          setDetail(data)
          setError('')
          if (initialPhotoId && !appliedInitialPhotoRef.current) {
            appliedInitialPhotoRef.current = true
            const idx = data.photos.findIndex((p) => p.id === initialPhotoId)
            if (idx >= 0) setLightboxIndex(idx)
          }
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load memories.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void load()
    return () => controller.abort()
  }, [eventId, refreshKey, initialPhotoId])

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    setPhotoError('')
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
    if (!allowed.includes(file.type)) {
      setPhotoError('Only JPG, PNG, WEBP or GIF images are allowed.')
      e.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setPhotoError('Image size must not exceed 5 MB.')
      e.target.value = ''
      return
    }
    setSelectedFile(file)
    setFilePreview(URL.createObjectURL(file))
  }

  async function handlePhotoUpload(e: FormEvent) {
    e.preventDefault()
    if (!selectedFile || isUploadingPhoto) return

    setIsUploadingPhoto(true)
    setPhotoError('')
    try {
      await uploadMemoryPhoto(eventId, selectedFile, caption)
      setSelectedFile(null)
      setFilePreview(null)
      setCaption('')
      if (fileInputRef.current) fileInputRef.current.value = ''
      showToast({ message: 'Memory photo shared!', variant: 'success' })
      setRefreshKey((k) => k + 1)
      onMemoryUpdated()
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Failed to upload photo.')
    } finally {
      setIsUploadingPhoto(false)
    }
  }

  async function handleDeletePhoto(photoId: string) {
    if (deletingPhotoId) return
    setDeletingPhotoId(photoId)
    try {
      await deleteMemoryPhoto(eventId, photoId)
      showToast({ message: 'Photo removed.', variant: 'info' })
      setRefreshKey((k) => k + 1)
      onMemoryUpdated()
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Failed to remove photo.')
    } finally {
      setDeletingPhotoId(null)
    }
  }

  async function handleSubmitRating(e: FormEvent) {
    e.preventDefault()
    if (!detail?.can_rate || isSubmittingRating) return
    if (score < 1 || score > 5) {
      setRatingError('Please pick 1 to 5 stars.')
      return
    }

    setIsSubmittingRating(true)
    setRatingError('')
    try {
      await createRating(eventId, {
        score,
        ...(reviewText.trim() ? { comment: reviewText.trim() } : {}),
      })
      setScore(0)
      setReviewText('')
      showToast({ message: 'Rating submitted!', variant: 'success' })
      setRefreshKey((k) => k + 1)
      onMemoryUpdated()
    } catch (err) {
      setRatingError(err instanceof Error ? err.message : 'Failed to submit rating.')
    } finally {
      setIsSubmittingRating(false)
    }
  }

  async function handleToggleHeart() {
    if (!detail || isTogglingHeart) return
    setIsTogglingHeart(true)
    try {
      const updated = await toggleMemoryHeart(eventId)
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              has_hearted: updated.has_hearted,
              hearts_count: updated.hearts_count,
            }
          : prev,
      )
      onMemoryUpdated()
    } finally {
      setIsTogglingHeart(false)
    }
  }

  async function handlePostComment(e: FormEvent) {
    e.preventDefault()
    if (!commentText.trim() || isPostingComment) return

    setIsPostingComment(true)
    setCommentError('')
    try {
      const created = await addMemoryComment(eventId, commentText)
      setCommentText('')
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              comments: [...prev.comments, created],
              comments_count: prev.comments_count + 1,
            }
          : prev,
      )
      onMemoryUpdated()
    } catch (err) {
      setCommentError(err instanceof Error ? err.message : 'Failed to post comment.')
    } finally {
      setIsPostingComment(false)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ac-overlay p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="memory-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[90dvh] w-full max-w-[960px] flex-col overflow-hidden rounded-4xl border-4 border-ac-surface-elevated bg-ac-background shadow-2xl"
      >
        {/* Header */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-ac-border bg-ac-surface-elevated px-5 py-4 sm:px-7">
          <div className="min-w-0 flex-1">
            <h2 id="memory-modal-title" className="truncate text-xl font-semibold text-ac-text-strong">
              {detail?.title ?? 'Event memories'}
            </h2>
            {detail && (
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ac-muted">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays size={13} aria-hidden="true" />
                  {new Date(detail.ends_at).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
                <span className="inline-flex items-center gap-1">
                  <MapPin size={13} aria-hidden="true" />
                  {detail.place}
                </span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Link
              to={`/events/${eventId}`}
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-full border border-ac-border-strong bg-ac-secondary px-3.5 py-1.5 text-xs font-medium text-ac-text-strong transition-colors hover:bg-ac-secondary-hover"
            >
              View event <ArrowRight size={13} aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close memories dialog"
              className="cursor-pointer rounded-full p-2 text-ac-muted transition-colors hover:bg-ac-hover hover:text-ac-text-strong"
            >
              <X size={20} />
            </button>
          </div>
        </header>

        {/* Body */}
        <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto p-5 sm:p-7">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-16">
              <LoadingSpinner size={34} className="text-ac-primary-strong" />
              <p className="text-sm text-ac-muted">Loading event memories...</p>
            </div>
          ) : error ? (
            <Alert variant="error">{error}</Alert>
          ) : detail ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
              {/* Left: Photos + Ratings */}
              <div className="space-y-6">
                {/* Community photos */}
                <section className="rounded-3xl border border-ac-border bg-ac-surface-elevated p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-base font-semibold text-ac-text-strong">
                      <Camera size={18} className="text-ac-primary-strong" aria-hidden="true" />
                      Community photos ({detail.photos.length})
                    </h3>
                  </div>

                  {detail.can_post_photos && (
                    <form
                      onSubmit={(e) => void handlePhotoUpload(e)}
                      className={`mb-4 rounded-2xl border p-3.5 ${
                        initialFocus === 'photos'
                          ? 'border-ac-primary-strong bg-ac-secondary/60'
                          : 'border-ac-border bg-ac-surface'
                      }`}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={handleFileChange}
                        className="hidden"
                        id="memory-photo-upload"
                      />

                      {filePreview ? (
                        <div className="space-y-3">
                          <div className="relative h-44 w-full overflow-hidden rounded-xl">
                            <img
                              src={filePreview}
                              alt="Preview"
                              className="size-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedFile(null)
                                setFilePreview(null)
                                if (fileInputRef.current) fileInputRef.current.value = ''
                              }}
                              aria-label="Clear selected photo"
                              className="absolute top-2 right-2 cursor-pointer rounded-full bg-black/55 p-1.5 text-white hover:bg-black/80"
                            >
                              <X size={16} />
                            </button>
                          </div>
                          <Input
                            type="text"
                            placeholder="Add a short caption (optional)..."
                            value={caption}
                            maxLength={300}
                            onChange={(e) => setCaption(e.target.value)}
                            className="bg-ac-input py-2 text-sm"
                          />
                          <button
                            type="submit"
                            disabled={isUploadingPhoto}
                            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-ac-primary-strong py-2.5 text-sm font-medium text-ac-on-primary transition-colors hover:bg-ac-primary-strong-hover disabled:opacity-50"
                          >
                            {isUploadingPhoto && <LoadingSpinner size={16} />}
                            {isUploadingPhoto ? 'Posting photo...' : 'Post photo'}
                          </button>
                        </div>
                      ) : (
                        <label
                          htmlFor="memory-photo-upload"
                          className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-ac-border-strong bg-ac-surface-elevated px-4 py-3 text-sm font-medium text-ac-primary-strong transition-colors hover:bg-ac-hover"
                        >
                          <Upload size={16} aria-hidden="true" />
                          Add a photo from this event
                        </label>
                      )}

                      {photoError && (
                        <p role="alert" className="mt-2 text-xs text-ac-danger">
                          {photoError}
                        </p>
                      )}
                    </form>
                  )}

                  {detail.photos.length === 0 ? (
                    <p className="py-6 text-center text-sm text-ac-muted">
                      No memory photos shared yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {detail.photos.map((photo, index) => {
                        const canDelete =
                          user?.id === photo.uploader.id || user?.id === detail.creator.id
                        return (
                          <figure
                            key={photo.id}
                            className="group overflow-hidden rounded-2xl border border-ac-border bg-ac-surface"
                          >
                            <div className="relative aspect-[4/3] w-full overflow-hidden">
                              <button
                                type="button"
                                onClick={() => setLightboxIndex(index)}
                                aria-label={`View photo ${index + 1} full screen`}
                                className="block size-full cursor-pointer"
                              >
                                <img
                                  src={resolveImageUrl(photo.image_url)}
                                  alt={photo.caption || detail.title}
                                  className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                />
                              </button>
                              <span className="pointer-events-none absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
                                <Expand size={11} />
                                View
                              </span>
                              {canDelete && (
                                <button
                                  type="button"
                                  disabled={deletingPhotoId === photo.id}
                                  onClick={() => void handleDeletePhoto(photo.id)}
                                  aria-label="Delete photo"
                                  className="absolute top-2 right-2 cursor-pointer rounded-full bg-black/55 p-1.5 text-white transition-colors hover:bg-red-600 disabled:opacity-50"
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                            <figcaption className="p-2.5 text-xs">
                              {photo.caption && (
                                <p className="mb-1 text-ac-text-strong">{photo.caption}</p>
                              )}
                              <p className="text-[11px] text-ac-muted">
                                Shared by {photo.uploader.display_name}
                              </p>
                            </figcaption>
                          </figure>
                        )
                      })}
                    </div>
                  )}
                </section>

                {/* Ratings & Reviews */}
                <section className="rounded-3xl border border-ac-border bg-ac-surface-elevated p-4 sm:p-5">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-base font-semibold text-ac-text-strong">
                      <Star size={18} className="text-yellow-500" fill="currentColor" />
                      Attendee reviews ({detail.rating_count})
                    </h3>
                    {detail.average_rating !== null && (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                        {detail.average_rating.toFixed(1)} / 5
                      </span>
                    )}
                  </div>

                  {detail.can_rate && (
                    <form
                      onSubmit={(e) => void handleSubmitRating(e)}
                      className={`mb-4 flex flex-col gap-3 rounded-2xl border p-4 ${
                        initialFocus === 'rate'
                          ? 'border-ac-primary-strong bg-ac-secondary/60'
                          : 'border-ac-border bg-ac-surface'
                      }`}
                    >
                      <p className="text-sm font-medium text-ac-text-strong">Rate your experience</p>
                      <div className="flex items-center gap-3">
                        <StarRating
                          value={score}
                          onChange={setScore}
                          disabled={isSubmittingRating}
                          size={26}
                        />
                        <span className="text-xs text-ac-muted">{score}/5</span>
                      </div>
                      <Textarea
                        value={reviewText}
                        onChange={(e) => setReviewText(e.target.value)}
                        placeholder="Share what you liked about this event (optional)..."
                        maxLength={500}
                        rows={2}
                        className="resize-none bg-ac-input text-sm"
                      />
                      {ratingError && <Alert variant="error">{ratingError}</Alert>}
                      <button
                        type="submit"
                        disabled={score === 0 || isSubmittingRating}
                        className="cursor-pointer rounded-xl bg-ac-primary-strong py-2.5 text-sm font-medium text-ac-on-primary transition-colors hover:bg-ac-primary-strong-hover disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isSubmittingRating ? 'Submitting...' : 'Submit rating'}
                      </button>
                    </form>
                  )}

                  {detail.ratings.length === 0 ? (
                    <p className="py-4 text-center text-sm text-ac-muted">No reviews yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {detail.ratings.map((rating) => (
                        <div
                          key={rating.id}
                          className="rounded-2xl border border-ac-border bg-ac-surface p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium text-ac-text-strong">
                              {rating.rater.display_name}
                            </span>
                            <StarRating value={rating.score} size={15} />
                          </div>
                          {rating.comment && (
                            <p className="mt-1.5 text-xs leading-relaxed text-ac-text">
                              {rating.comment}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>

              {/* Right: Hearts & Comments */}
              <aside className="flex flex-col rounded-3xl border border-ac-border bg-ac-surface-elevated p-4 sm:p-5">
                <div className="flex items-center justify-between border-b border-ac-border pb-3">
                  <h3 className="flex items-center gap-2 text-base font-semibold text-ac-text-strong">
                    <MessageCircle size={18} className="text-ac-primary-strong" aria-hidden="true" />
                    Reactions & Comments
                  </h3>

                  <button
                    type="button"
                    disabled={isTogglingHeart}
                    onClick={() => void handleToggleHeart()}
                    aria-pressed={detail.has_hearted}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      detail.has_hearted
                        ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
                        : 'border-ac-border bg-ac-surface text-ac-text hover:bg-ac-hover'
                    }`}
                  >
                    <Heart
                      size={14}
                      fill={detail.has_hearted ? 'currentColor' : 'none'}
                      aria-hidden="true"
                    />
                    <span>{detail.hearts_count}</span>
                  </button>
                </div>

                <div className="custom-scrollbar my-4 flex max-h-[340px] min-h-[180px] flex-1 flex-col gap-2.5 overflow-y-auto pr-1">
                  {detail.comments.length === 0 ? (
                    <p className="m-auto text-center text-sm text-ac-muted">
                      No comments yet. Be the first to react!
                    </p>
                  ) : (
                    detail.comments.map((comment) => (
                      <div
                        key={comment.id}
                        className="rounded-2xl border border-ac-border bg-ac-surface p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-ac-text-strong">
                            {comment.author.display_name}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-ac-muted">
                              {new Date(comment.created_at).toLocaleDateString('en-GB')}
                            </span>
                            {comment.author.id !== user?.id && (
                              <button
                                type="button"
                                onClick={() =>
                                  setReportComment({
                                    id: comment.id,
                                    content: comment.content.slice(0, 100),
                                  })
                                }
                                aria-label="Report comment"
                                title="Report comment"
                                className="cursor-pointer rounded-full p-0.5 text-ac-muted hover:bg-rose-50 hover:text-ac-danger dark:hover:bg-rose-950/40"
                              >
                                <Flag size={11} aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-ac-text">
                          {comment.content}
                        </p>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={(e) => void handlePostComment(e)}
                  className="mt-auto space-y-2 border-t border-ac-border pt-3"
                >
                  {commentError && <Alert variant="error">{commentError}</Alert>}
                  <div className="flex items-center gap-2">
                    <Input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Write a comment..."
                      maxLength={500}
                      aria-label="Write a comment"
                      className="bg-ac-input py-2.5 text-sm"
                    />
                    <button
                      type="submit"
                      disabled={!commentText.trim() || isPostingComment}
                      aria-label="Send comment"
                      className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-xl bg-ac-primary-strong text-ac-on-primary transition-colors hover:bg-ac-primary-strong-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isPostingComment ? <LoadingSpinner size={16} /> : <Send size={16} />}
                    </button>
                  </div>
                </form>
              </aside>
            </div>
          ) : null}
        </div>
      </div>

      {/* Fullscreen Photo Lightbox */}
      {detail && lightboxIndex !== null && detail.photos[lightboxIndex] && (
        <div
          className="fixed inset-0 z-60 flex flex-col items-center justify-between bg-[#151022]/92 p-4 text-white backdrop-blur-md sm:p-6"
          onClick={(e) => {
            e.stopPropagation()
            setLightboxIndex(null)
          }}
        >
          <div
            className="flex w-full max-w-[1100px] items-center justify-between gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium tabular-nums">
              {lightboxIndex + 1} / {detail.photos.length}
            </span>
            <p className="truncate text-sm font-medium text-white/90">
              {detail.photos[lightboxIndex].caption || detail.title}
            </p>
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Close photo viewer"
              className="cursor-pointer rounded-full bg-white/15 p-2 text-white transition-colors hover:bg-white/25"
            >
              <X size={20} />
            </button>
          </div>

          <div
            className="relative flex min-h-0 w-full max-w-[1100px] flex-1 items-center justify-center py-4"
            onClick={(e) => e.stopPropagation()}
          >
            {detail.photos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) =>
                    prev === null ? 0 : (prev - 1 + detail.photos.length) % detail.photos.length,
                  )
                }
                aria-label="Previous photo"
                className="absolute left-1 z-10 grid size-11 cursor-pointer place-items-center rounded-full bg-white/90 text-[#2c1d54] shadow-xl transition-transform hover:scale-105 hover:bg-white sm:left-3"
              >
                <ChevronLeft size={22} />
              </button>
            )}

            <img
              src={resolveImageUrl(detail.photos[lightboxIndex].image_url)}
              alt={detail.photos[lightboxIndex].caption || detail.title}
              className="max-h-[72dvh] max-w-full rounded-2xl object-contain shadow-2xl"
            />

            {detail.photos.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex((prev) =>
                    prev === null ? 0 : (prev + 1) % detail.photos.length,
                  )
                }
                aria-label="Next photo"
                className="absolute right-1 z-10 grid size-11 cursor-pointer place-items-center rounded-full bg-white/90 text-[#2c1d54] shadow-xl transition-transform hover:scale-105 hover:bg-white sm:right-3"
              >
                <ChevronRight size={22} />
              </button>
            )}
          </div>

          <div
            className="flex w-full max-w-[820px] flex-col items-center gap-2.5"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-xs text-white/80">
              Shared by {detail.photos[lightboxIndex].uploader.display_name}
            </p>
            {detail.photos.length > 1 && (
              <div className="custom-scrollbar flex max-w-full items-center gap-2 overflow-x-auto pb-1">
                {detail.photos.map((photo, idx) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`Jump to photo ${idx + 1}`}
                    className={`h-12 w-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 transition-all ${
                      idx === lightboxIndex
                        ? 'scale-105 border-ac-primary opacity-100'
                        : 'border-transparent opacity-55 hover:opacity-90'
                    }`}
                  >
                    <img
                      src={resolveImageUrl(photo.image_url)}
                      alt=""
                      className="size-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
      <ReportModal
        isOpen={reportComment !== null}
        targetType="memory_comment"
        targetId={reportComment?.id ?? ''}
        targetLabel={reportComment?.content}
        onClose={() => setReportComment(null)}
      />
    </div>,
    document.body,
  )
}
