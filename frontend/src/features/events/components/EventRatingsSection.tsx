import { useEffect, useState } from 'react'
import { Eye, Star } from 'lucide-react'
import type { EventRatingsData } from '../types/rating.types'
import StarRating from './StarRating'
import { getEventRatings, createRating } from '../api/events.api'
import type { EventDetails } from '../types/event.types'
import { useAuth } from '../../auth/hooks/useAuth'
import { ApiError } from '../../../shared/api/ApiError'
import Avatar from '../../../shared/ui/Avatar'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import Textarea from '../../../shared/ui/Textarea'
import Alert from '../../../shared/ui/Alert'
import UserProfileModal, {
  type ProfilePreviewUser,
} from '../../profiles/components/UserProfileModal'

type EventRatingsSectionProps = {
  event: EventDetails
  now: number
}

export default function EventRatingsSection({ event, now }: EventRatingsSectionProps) {
  const eventId = event.id
  const { user } = useAuth()
  const [data, setData] = useState<EventRatingsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [score, setScore] = useState(0)
  const [comment, setComment] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const [refreshKey, setRefreshKey] = useState(0)
  const [hasRatingConflict, setHasRatingConflict] = useState(false)
  const [selectedProfile, setSelectedProfile] = useState<ProfilePreviewUser | null>(null)

  const endTime = new Date(event.ends_at).getTime()
  const sevenDays = 7 * 24 * 60 * 60 * 1000

  const isRatingWindowOpen = now >= endTime && now < endTime + sevenDays

  const isAcceptedParticipant = !event.is_creator && event.my_application_status === 'accepted'

  const hasAlreadyRated =
    hasSubmitted || (data?.ratings.some((rating) => rating.rater_id === user?.id) ?? false)

  const canRate =
    !!user &&
    data !== null &&
    !isLoading &&
    !error &&
    !hasRatingConflict &&
    event.status !== 'cancelled' &&
    isAcceptedParticipant &&
    isRatingWindowOpen &&
    !hasAlreadyRated

  useEffect(() => {
    const controller = new AbortController()

    async function loadRatings() {
      try {
        const result = await getEventRatings(eventId, controller.signal)

        if (!controller.signal.aborted) {
          setData(result)
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load event ratings.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    void loadRatings()

    return () => controller.abort()
  }, [eventId, refreshKey])

  function reloadRatings() {
    setIsLoading(true)
    setError('')
    setRefreshKey((previous) => previous + 1)
  }

  async function handleSubmitRating() {
    if (!canRate || isSubmitting) return

    if (!Number.isInteger(score) || score < 1 || score > 5) {
      setSubmitError('Please select a rating from 1 to 5.')
      return
    }

    if (comment.length > 500) {
      setSubmitError('Comment must not exceed 500 characters.')
      return
    }

    setIsSubmitting(true)
    setSubmitError('')

    try {
      await createRating(eventId, {
        score,
        ...(comment.trim() ? { comment: comment.trim() } : {}),
      })

      setHasSubmitted(true)
      setScore(0)
      setComment('')

      reloadRatings()
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to submit rating.')

      if (err instanceof ApiError && err.statusCode === 409) {
        setHasRatingConflict(true)
      }

      reloadRatings()
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="flex flex-col gap-4 px-2 pb-3">
      <h3 className="text-2xl text-ac-text-strong">Event ratings</h3>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-6">
          <LoadingSpinner size={22} className="text-ac-primary-strong" />
          <span className="text-sm text-ac-muted">Loading ratings...</span>
        </div>
      ) : error ? (
        <div className="flex flex-col items-start gap-3">
          <Alert variant="error">{error}</Alert>

          <button
            type="button"
            onClick={reloadRatings}
            className="cursor-pointer rounded-xl bg-ac-secondary px-4 py-2 text-sm text-ac-text-strong hover:bg-ac-secondary-hover"
          >
            Try again
          </button>
        </div>
      ) : data ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Star size={28} fill="currentColor" className="text-yellow-500" />

            <span className="text-3xl text-ac-text-strong">
              {data.average_rating?.toFixed(1) ?? '—'}
            </span>

            <span className="text-ac-muted">
              / 5 · {data.rating_count} {data.rating_count === 1 ? 'rating' : 'ratings'}
            </span>
          </div>
          {hasAlreadyRated ? (
            <Alert variant="success">
              {hasSubmitted
                ? 'Your rating has been submitted successfully!'
                : 'You have already rated this event.'}
            </Alert>
          ) : canRate ? (
            <form
              className="flex flex-col gap-3 rounded-xl border border-ac-border bg-ac-surface p-4"
              onSubmit={(event) => {
                event.preventDefault()
                void handleSubmitRating()
              }}
            >
              <h4 className="text-lg text-ac-text-strong">Rate your experience</h4>

              <p className="text-sm text-ac-muted">How was the event?</p>

              <div className="flex items-center gap-3">
                <StarRating value={score} onChange={setScore} disabled={isSubmitting} size={30} />

                <span className="text-sm text-ac-muted">{score}/5</span>
              </div>

              <Textarea
                name="rating-comment"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
                placeholder="Share your experience (optional)..."
                aria-label="Rating comment"
                maxLength={500}
                rows={3}
                disabled={isSubmitting}
                className="resize-none text-sm"
              />

              <span className="text-right text-xs text-ac-muted">{comment.length}/500</span>

              {hasSubmitted && (
                <Alert variant="success">Your rating has been submitted successfully!</Alert>
              )}

              {submitError && !hasAlreadyRated && <Alert variant="error">{submitError}</Alert>}

              <button
                type="submit"
                disabled={score === 0 || isSubmitting}
                className="cursor-pointer rounded-xl bg-ac-secondary px-4 py-3 text-ac-text-strong font-medium transition-colors hover:bg-ac-secondary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? 'Submitting...' : 'Submit rating'}
              </button>
            </form>
          ) : isAcceptedParticipant && !isRatingWindowOpen ? (
            <p className="text-sm text-ac-muted">The rating period has ended.</p>
          ) : null}

          {data.ratings.length === 0 ? (
            <p className="rounded-xl border border-ac-border bg-ac-surface p-4 text-sm text-ac-muted">
              No ratings yet.
            </p>
          ) : (
            data.ratings.map((rating) => (
              <article
                key={rating.id}
                className="flex flex-col gap-3 rounded-xl border border-ac-border bg-ac-surface p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedProfile({
                        ...rating.rater,
                        roleLabel: 'Attendee',
                      })
                    }
                    aria-label={`View ${rating.rater.display_name}'s profile`}
                    className="group flex min-w-0 cursor-pointer items-center gap-3 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong"
                  >
                    <div className="relative w-fit shrink-0 rounded-full ring-2 ring-transparent transition-all group-hover:ring-ac-primary">
                      <Avatar
                        src={rating.rater.avatar_url}
                        name={rating.rater.display_name}
                        size="xs"
                      />

                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 grid place-items-center rounded-full bg-ac-overlay text-white opacity-0 transition-opacity group-hover:opacity-100"
                      >
                        <Eye size={16} />
                      </span>
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-medium text-ac-text-strong transition-colors group-hover:text-ac-primary-strong">
                          {rating.rater.display_name}
                        </p>
                        <span className="hidden shrink-0 rounded-full bg-ac-secondary px-2 py-0.5 text-[11px] font-medium text-ac-primary-strong opacity-0 transition-opacity group-hover:opacity-100 sm:inline-block">
                          View profile
                        </span>
                      </div>

                      <p className="text-xs text-ac-muted">
                        {new Date(rating.created_at).toLocaleDateString('en-GB')}
                      </p>
                    </div>
                  </button>

                  <StarRating value={rating.score} size={18} />
                </div>

                {rating.comment && (
                  <p className="whitespace-pre-wrap wrap-break-word text-sm text-ac-text">
                    {rating.comment}
                  </p>
                )}
              </article>
            ))
          )}
        </>
      ) : null}

      {selectedProfile && (
        <UserProfileModal
          key={selectedProfile.id}
          user={selectedProfile}
          onClose={() => setSelectedProfile(null)}
        />
      )}
    </section>
  )
}
