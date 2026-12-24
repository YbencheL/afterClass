import { Bookmark, ChevronLeft, Clock, Flag, Pencil, Share2 } from 'lucide-react'
import { useNavigate } from 'react-router'
import type { ApplicationStatus } from '../types/event.types'

type EventDetailsHeaderProps = {
  isCreator: boolean
  applicationStatus: ApplicationStatus | null
  canEditEvent: boolean
  canCancelEvent: boolean
  isCancellingEvent: boolean
  isProcessingApplication: boolean
  onCancelEvent: () => void | Promise<void>
  canCancelRequest: boolean
  canLeaveEvent: boolean
  isWithdrawing: boolean
  onWithdrawApplication: () => void | Promise<void>
  canInviteFriends: boolean
  onInviteFriends: () => void
  canApply: boolean
  isApplying: boolean
  onApply: () => void | Promise<void>
  isSaved: boolean
  isSaving: boolean
  onToggleSave: () => void | Promise<void>
  onShare: () => void
  onReport: () => void
  canWaitlist: boolean
  waitlistPosition: number | null
  isUpdatingWaitlist: boolean
  onToggleWaitlist: () => void | Promise<void>
  eventId: string
}

export default function EventDetailsHeader({
  eventId,
  isCreator,
  applicationStatus,
  canEditEvent,
  canCancelEvent,
  isCancellingEvent,
  isProcessingApplication,
  onCancelEvent,
  canCancelRequest,
  canLeaveEvent,
  isWithdrawing,
  onWithdrawApplication,
  canInviteFriends,
  onInviteFriends,
  canApply,
  isApplying,
  onApply,
  isSaved,
  isSaving,
  onToggleSave,
  onShare,
  onReport,
  canWaitlist,
  waitlistPosition,
  isUpdatingWaitlist,
  onToggleWaitlist,
}: EventDetailsHeaderProps) {
  const navigate = useNavigate()

  const actionButtonStyle =
    'flex-1 whitespace-nowrap cursor-pointer rounded-full border border-ac-border bg-ac-secondary px-3 py-2 text-sm text-ac-text-strong transition-colors hover:bg-ac-secondary-hover sm:flex-none sm:px-5 sm:py-3 sm:text-base'

  const iconButtonStyle =
    'grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border border-ac-border bg-ac-surface-elevated/90 text-ac-text transition-colors hover:bg-ac-hover disabled:opacity-50'

  const dangerButtonStyle =
    'flex-1 whitespace-nowrap cursor-pointer rounded-full border border-rose-300/70 bg-rose-50 px-3 py-2 text-sm text-ac-danger transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 sm:flex-none sm:px-5 sm:py-3 sm:text-base'

  return (
    <header
      className="flex shrink-0 flex-col gap-3 px-2 py-1
      sm:px-6 lg:flex-row lg:flex-wrap
      lg:items-center lg:justify-between"
    >
      {/* Back button and title */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="Go back"
          onClick={() => navigate(-1)}
          className="cursor-pointer text-ac-text-strong hover:text-ac-primary-strong transition-colors"
        >
          <ChevronLeft size={30} />
        </button>
        <h1 className="text-xl text-ac-text-strong sm:text-2xl lg:text-3xl">Event's full details</h1>{' '}
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap items-center gap-2 font-medium text-ac-text">
        {canEditEvent && (
          <button
            type="button"
            onClick={() => navigate(`/events/${eventId}/edit`)}
            className={`${actionButtonStyle} inline-flex items-center justify-center gap-1.5`}
          >
            <Pencil size={15} aria-hidden="true" />
            Edit event
          </button>
        )}

        {(isCreator || applicationStatus === 'accepted') && (
          <button
            type="button"
            className={actionButtonStyle}
            onClick={() => navigate(`/events/${eventId}/chat`)}
          >
            Group chat
          </button>
        )}

        {canInviteFriends && (
          <button type="button" onClick={onInviteFriends} className={actionButtonStyle}>
            Invite friend
          </button>
        )}

        {canApply && (
          <button
            type="button"
            onClick={onApply}
            disabled={isApplying}
            className={`${actionButtonStyle}
            disabled:cursor-not-allowed disabled:opacity-50`}
          >
            {isApplying ? 'Applying...' : 'Apply'}
          </button>
        )}

        {canWaitlist && (
          <button
            type="button"
            onClick={onToggleWaitlist}
            disabled={isUpdatingWaitlist}
            className={`${actionButtonStyle} inline-flex items-center justify-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-50`}
          >
            <Clock size={15} aria-hidden="true" />
            {isUpdatingWaitlist
              ? 'Updating...'
              : waitlistPosition !== null
                ? `On waitlist (#${waitlistPosition})`
                : 'Join waitlist'}
          </button>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleSave}
            disabled={isSaving}
            aria-label={isSaved ? 'Remove bookmark' : 'Save event'}
            aria-pressed={isSaved}
            title={isSaved ? 'Saved' : 'Save event'}
            className={`grid size-10 shrink-0 cursor-pointer place-items-center rounded-full border transition-colors disabled:opacity-50 ${
              isSaved
                ? 'border-ac-primary-strong bg-ac-primary-strong text-ac-on-primary hover:bg-ac-primary-strong-hover'
                : 'border-ac-border bg-ac-surface-elevated/90 text-ac-text hover:bg-ac-hover'
            }`}
          >
            <Bookmark size={16} className={isSaved ? 'fill-current' : ''} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onShare}
            aria-label="Share event"
            title="Share event"
            className={iconButtonStyle}
          >
            <Share2 size={16} aria-hidden="true" />
          </button>
          {!isCreator && (
            <button
              type="button"
              onClick={onReport}
              aria-label="Report event"
              title="Report event"
              className={`${iconButtonStyle} text-ac-danger hover:bg-rose-50 dark:hover:bg-rose-950/40`}
            >
              <Flag size={15} aria-hidden="true" />
            </button>
          )}
        </div>

        {(canCancelEvent || canCancelRequest || canLeaveEvent) && (
          <div className="mt-1 flex w-full gap-2 border-t border-ac-border pt-2 sm:mt-0 sm:ml-6 sm:w-auto sm:border-t-0 sm:border-l sm:border-ac-border-strong sm:pt-0 sm:pl-6">
            {canCancelEvent && (
              <button
                type="button"
                onClick={onCancelEvent}
                disabled={isCancellingEvent || isProcessingApplication}
                className={`${dangerButtonStyle}
                disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {isCancellingEvent ? 'Cancelling...' : 'Cancel event'}
              </button>
            )}

            {canCancelRequest && (
              <button
                type="button"
                onClick={onWithdrawApplication}
                disabled={isWithdrawing}
                className={`${dangerButtonStyle}
                disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {isWithdrawing ? 'Cancelling...' : 'Cancel request'}
              </button>
            )}

            {canLeaveEvent && (
              <button
                type="button"
                onClick={onWithdrawApplication}
                disabled={isWithdrawing}
                className={`${dangerButtonStyle}
                disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {isWithdrawing ? 'Leaving...' : 'Leave event'}
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  )
}
