import { ChevronLeft } from 'lucide-react'
import { useNavigate } from 'react-router'
import type { ApplicationStatus } from '../types/event.types'

type EventDetailsHeaderProps = {
  isCreator: boolean
  applicationStatus: ApplicationStatus | null
  canCancelEvent: boolean
  isCancellingEvent: boolean
  isProcessingApplication: boolean
  onCancelEvent: () => Promise<void>
  canCancelRequest: boolean
  canLeaveEvent: boolean
  isWithdrawing: boolean
  onWithdrawApplication: () => Promise<void>
}

export default function EventDetailsHeader({
  isCreator,
  applicationStatus,
  canCancelEvent,
  isCancellingEvent,
  isProcessingApplication,
  onCancelEvent,
  canCancelRequest,
  canLeaveEvent,
  isWithdrawing,
  onWithdrawApplication,
}: EventDetailsHeaderProps) {
  const navigate = useNavigate()

  const actionButtonStyle =
    'cursor-pointer rounded-full bg-[#e8e3f5] px-5 py-3 text-md transition-colors hover:bg-[#ded7ef]'

  const dangerButtonStyle =
    'cursor-pointer rounded-full border border-[#F5D5D5] bg-[#FDF1F1] px-5 py-3 text-md  transition-colors hover:bg-[#FBE5E7]'

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 px-6 py-1">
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

        <h1 className="text-3xl">Event's full details</h1>
      </div>

      {/* Action buttons */}
      <div className="flex items-center gap-2 text-[#585858] font-medium">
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

        {(isCreator || applicationStatus === 'accepted') && (
          <button type="button" className={actionButtonStyle}>
            Group chat
          </button>
        )}

        {(isCreator || applicationStatus === 'accepted' || applicationStatus === 'pending') && (
          <button type="button" className={actionButtonStyle}>
            Invite friend
          </button>
        )}
      </div>
    </header>
  )
}
