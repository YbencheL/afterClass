import { ChevronLeft, Pencil } from 'lucide-react'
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
}: EventDetailsHeaderProps) {
  const navigate = useNavigate()

  const actionButtonStyle =
    'flex-1 whitespace-nowrap cursor-pointer rounded-full bg-[#e8e3f5] px-3 py-2 text-sm transition-colors hover:bg-[#ded7ef] sm:flex-none sm:px-5 sm:py-3 sm:text-base'

  const dangerButtonStyle =
    'flex-1 whitespace-nowrap cursor-pointer rounded-full border border-[#F5D5D5] bg-[#FDF1F1] px-3 py-2 text-sm transition-colors hover:bg-[#FBE5E7] sm:flex-none sm:px-5 sm:py-3 sm:text-base'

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
          className="cursor-pointer"
        >
          <ChevronLeft size={30} />
        </button>
        <h1 className="text-xl sm:text-2xl lg:text-3xl">Event's full details</h1>{' '}
      </div>

      {/* Action buttons */}
      <div className="flex flex-wrap items-center gap-2 font-medium text-[#585858]">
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

        {(canCancelEvent || canCancelRequest || canLeaveEvent) && (
          <div className="mt-1 flex w-full gap-2 border-t border-[#e5e1ed] pt-2 sm:mt-0 sm:ml-6 sm:w-auto sm:border-t-0 sm:border-l sm:border-[#ddd6ef] sm:pt-0 sm:pl-6">
            {canCancelEvent && (
              <button
                type="button"
                onClick={onCancelEvent}
                disabled={isCancellingEvent || isProcessingApplication}
                className={`${dangerButtonStyle} text-[#9e4750]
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
                className={`${dangerButtonStyle} text-[#9e4750]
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
                className={`${dangerButtonStyle} text-[#9e4750]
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
