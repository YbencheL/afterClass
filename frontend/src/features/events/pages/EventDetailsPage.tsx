import EventDetailsHeader from '../components/EventDetailsHeader'
import EventDetailsCard from '../components/EventDetailsCard'
import { useParams } from 'react-router'
import { useState, useEffect } from 'react'
import { AlertCircle } from 'lucide-react'
import InviteFriendsModal from '../components/InviteFriendsModal'
import type { EventDetails, EventApplication } from '../types/event.types'
import {
  getEventDetails,
  listEventApplications,
  acceptApplication,
  rejectApplication,
  kickApplication,
  cancelEvent,
  withdrawApplication,
  applyToEvent,
} from '../api/events.api'
import EventParticipantsPanel from '../components/EventParticipantsPanel'
import { ApiError } from '../../../shared/api/ApiError'

import { listFriends, listFriendRequests, addFriend } from '../../friends/api/friends.api'
import type { Friend } from '../../friends/types/friend.types'
import { useAuth } from '../../auth/hooks/useAuth'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import Button from '../../../shared/ui/Button'
import ConfirmModal from '../../../shared/ui/ConfirmModal'
import { useToast } from '../../../shared/ui/useToast'
import JoinEventTicketModal from '../components/JoinEventTicketModal'
import ShareEventModal from '../components/ShareEventModal'
import ReportModal from '../components/ReportModal'
import {
  joinEventWaitlist,
  leaveEventWaitlist,
  toggleSavedEvent,
} from '../api/features.api'

export default function EventDetailsPage() {
  const { eventId } = useParams<{ eventId: string }>()

  // Remount the component when the event ID changes to prevent
  // pending API actions from affecting another event's state.
  return <EventDetailsContent key={eventId} eventId={eventId} />
}

function EventDetailsContent({ eventId }: { eventId: string | undefined }) {
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)
  const [result, setResult] = useState<{
    eventId: string
    event: EventDetails | null
    error: string
  } | null>(null)
  const [applicationsResult, setApplicationsResult] = useState<{
    eventId: string
    applications: EventApplication[]
    error: string
  } | null>(null)
  const [processingApplicationId, setProcessingApplicationId] = useState<string | null>(null)
  const [isCancellingEvent, setIsCancellingEvent] = useState(false)
  const [isWithdrawing, setIsWithdrawing] = useState(false)
  const [friends, setFriends] = useState<Friend[]>([])
  const [outgoingRequestIds, setOutgoingRequestIds] = useState<string[]>([])
  const [incomingRequestIds, setIncomingRequestIds] = useState<string[]>([])
  const [isFriendsLoading, setIsFriendsLoading] = useState(true)
  const [friendsError, setFriendsError] = useState('')
  const [now, setNow] = useState(() => Date.now())
  const [addingFriendId, setAddingFriendId] = useState<string | null>(null)
  const [isApplying, setIsApplying] = useState(false)
  const [applyError, setApplyError] = useState('')
  const [isApplyTicketOpen, setIsApplyTicketOpen] = useState(false)
  const [confirmAction, setConfirmAction] = useState<'cancel-event' | 'withdraw' | null>(null)
  const [isShareOpen, setIsShareOpen] = useState(false)
  const [isReportOpen, setIsReportOpen] = useState(false)
  const [isSavingEvent, setIsSavingEvent] = useState(false)
  const [isUpdatingWaitlist, setIsUpdatingWaitlist] = useState(false)
  const { user } = useAuth()
  const { showToast } = useToast()
  const currentUserId = user?.id

  const [actionError, setActionError] = useState('')

  const [refreshKey, setRefreshKey] = useState(0)

  const currentResult = result?.eventId === eventId ? result : null

  const event = currentResult?.event ?? null

  const isCreator = event?.is_creator === true

  const isEventActive =
    event !== null &&
    (event.status === 'open' || event.status === 'locked') &&
    event.state !== 'past' &&
    event.state !== 'passed' &&
    new Date(event.ends_at).getTime() > now

  const canCancelEvent = isCreator && isEventActive

  const canEditEvent =
    event !== null &&
    isCreator &&
    isEventActive &&
    event.status === 'open' &&
    new Date(event.starts_at).getTime() > now

  const canAcceptApplications =
    event !== null &&
    isCreator &&
    isEventActive &&
    event.status === 'open' &&
    new Date(event.starts_at).getTime() > now &&
    event.free_slots > 0

  const canCancelRequest = !isCreator && isEventActive && event?.my_application_status === 'pending'

  const canLeaveEvent = !isCreator && isEventActive && event?.my_application_status === 'accepted'

  const canWaitlist =
    event !== null &&
    !isCreator &&
    isEventActive &&
    event.status === 'locked' &&
    new Date(event.starts_at).getTime() > now &&
    event.my_application_status !== 'accepted'

  async function handleToggleSaveEvent() {
    if (!event || isSavingEvent) return
    setIsSavingEvent(true)
    try {
      const nextSaved = await toggleSavedEvent(event.id)
      setResult((prev) =>
        prev && prev.event && prev.event.id === event.id
          ? { ...prev, event: { ...prev.event, is_saved: nextSaved } }
          : prev,
      )
      showToast({
        message: nextSaved ? 'Event saved to My Events.' : 'Removed from saved events.',
        variant: 'info',
      })
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Failed to update bookmark.',
        variant: 'error',
      })
    } finally {
      setIsSavingEvent(false)
    }
  }

  async function handleToggleWaitlist() {
    if (!event || isUpdatingWaitlist) return
    setIsUpdatingWaitlist(true)
    try {
      const meta =
        event.my_waitlist_position != null
          ? await leaveEventWaitlist(event.id)
          : await joinEventWaitlist(event.id)
      setResult((prev) =>
        prev && prev.event && prev.event.id === event.id
          ? {
              ...prev,
              event: {
                ...prev.event,
                waitlist_count: meta.waitlist_count,
                my_waitlist_position: meta.my_waitlist_position,
              },
            }
          : prev,
      )
      showToast({
        message:
          meta.my_waitlist_position != null
            ? `Joined waitlist at position #${meta.my_waitlist_position}.`
            : 'Left the waitlist.',
        variant: meta.my_waitlist_position != null ? 'success' : 'info',
      })
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : 'Could not update waitlist.',
        variant: 'error',
      })
    } finally {
      setIsUpdatingWaitlist(false)
    }
  }

  const canApply =
    event !== null &&
    !isCreator &&
    isEventActive &&
    event.status === 'open' &&
    new Date(event.starts_at).getTime() > now &&
    (event.my_application_status === null || event.my_application_status === 'withdrawn')

  const canInviteFriends =
    event !== null &&
    event.status === 'open' &&
    new Date(event.starts_at).getTime() > now &&
    (isCreator ||
      event.my_application_status === 'accepted' ||
      event.my_application_status === 'pending')

  const invitableFriends = event
    ? friends.filter(
        (friend) =>
          friend.id !== event.creator.id &&
          !event.accepted_members.some((member) => member.id === friend.id),
      )
    : []

  const currentApplications = applicationsResult?.eventId === eventId ? applicationsResult : null

  const pendingRequests =
    currentApplications?.applications.filter((application) => application.status === 'pending') ??
    []

  const acceptedApplications =
    currentApplications?.applications.filter((application) => application.status === 'accepted') ??
    []

  const isRequestsLoading = isCreator && !currentApplications

  const requestsError = currentApplications?.error ?? ''

  const error = !eventId ? 'Missing event ID.' : (currentResult?.error ?? '')

  const isLoading = Boolean(eventId && !currentResult)

  const canManageParticipants = isCreator && isEventActive

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!eventId) return

    const controller = new AbortController()

    async function loadEventDetails(id: string) {
      try {
        const data = await getEventDetails(id, controller.signal)

        if (!controller.signal.aborted) {
          setResult({
            eventId: id,
            event: data,
            error: '',
          })
        }
      } catch (err) {
        if (controller.signal.aborted) return

        setResult({
          eventId: id,
          event: null,
          error: err instanceof Error ? err.message : 'Failed to load event details.',
        })
      }
    }

    loadEventDetails(eventId)

    return () => controller.abort()
  }, [eventId, refreshKey])

  useEffect(() => {
    if (!eventId || !isCreator) return

    const controller = new AbortController()

    async function loadApplications(id: string) {
      try {
        const applications = await listEventApplications(id, controller.signal)

        if (!controller.signal.aborted) {
          setApplicationsResult({
            eventId: id,
            applications,
            error: '',
          })
        }
      } catch (err) {
        if (controller.signal.aborted) return

        setApplicationsResult({
          eventId: id,
          applications: [],
          error: err instanceof Error ? err.message : 'Failed to load requests.',
        })
      }
    }

    loadApplications(eventId)

    return () => controller.abort()
  }, [eventId, isCreator, refreshKey])

  function refreshEventData() {
    setResult(null)
    setApplicationsResult(null)
    setRefreshKey((previous) => previous + 1)
  }

  async function handleApplicationDecision(
    applicationId: string,
    decision: 'accept' | 'reject' | 'kick',
  ) {
    if (!event?.is_creator || !isEventActive || processingApplicationId || isCancellingEvent) return

    if (new Date(event.ends_at).getTime() <= Date.now()) {
      setActionError('This event has already ended.')
      return
    }

    if (decision === 'accept') {
      const isPending = pendingRequests.some((request) => request.id === applicationId)

      if (
        !canAcceptApplications ||
        !isPending ||
        new Date(event.starts_at).getTime() <= Date.now()
      ) {
        setActionError('This application can no longer be accepted.')
        return
      }
    }

    setProcessingApplicationId(applicationId)
    setActionError('')

    try {
      if (decision === 'accept') {
        await acceptApplication(applicationId)
        showToast({ message: 'Application accepted.', variant: 'success' })
      } else if (decision === 'reject') {
        await rejectApplication(applicationId)
        showToast({ message: 'Application declined.', variant: 'info' })
      } else {
        await kickApplication(applicationId)
        showToast({ message: 'Participant removed from event.', variant: 'info' })
      }

      refreshEventData()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to process application.')

      if (err instanceof ApiError && err.statusCode === 409) {
        refreshEventData()
      }
    } finally {
      setProcessingApplicationId(null)
    }
  }

  function handleCancelEvent() {
    if (!event || !canCancelEvent || isCancellingEvent || processingApplicationId) return
    setConfirmAction('cancel-event')
  }

  async function confirmCancelEvent() {
    if (!event || !canCancelEvent || isCancellingEvent || processingApplicationId) return

    if (new Date(event.ends_at).getTime() <= Date.now()) {
      setConfirmAction(null)
      setActionError('This event has already ended.')
      return
    }

    setIsCancellingEvent(true)
    setActionError('')

    try {
      await cancelEvent(event.id)
      setConfirmAction(null)
      showToast({ message: 'Event cancelled.', variant: 'info' })
      refreshEventData()
    } catch (err) {
      setConfirmAction(null)
      setActionError(err instanceof Error ? err.message : 'Failed to cancel event.')

      if (err instanceof ApiError && err.statusCode === 409) {
        refreshEventData()
      }
    } finally {
      setIsCancellingEvent(false)
    }
  }

  function handleWithdrawApplication() {
    if (!event || isWithdrawing || (!canCancelRequest && !canLeaveEvent)) return
    setConfirmAction('withdraw')
  }

  async function confirmWithdrawApplication() {
    if (!event || isWithdrawing || (!canCancelRequest && !canLeaveEvent)) return

    if (new Date(event.ends_at).getTime() <= Date.now()) {
      setConfirmAction(null)
      setActionError('This event has already ended.')
      return
    }

    setIsWithdrawing(true)
    setActionError('')

    try {
      await withdrawApplication(event.id)
      setConfirmAction(null)
      showToast({
        message: canCancelRequest ? 'Join request cancelled.' : 'You left the event.',
        variant: 'info',
      })
      refreshEventData()
    } catch (err) {
      setConfirmAction(null)
      setActionError(err instanceof Error ? err.message : 'Failed to withdraw your application.')

      if (err instanceof ApiError && err.statusCode === 409) {
        refreshEventData()
      }
    } finally {
      setIsWithdrawing(false)
    }
  }

  useEffect(() => {
    const controller = new AbortController()

    async function loadFriends() {
      try {
        const [data, reqs] = await Promise.all([
          listFriends(controller.signal, eventId),
          listFriendRequests(controller.signal).catch(() => ({ incoming: [], outgoing: [] })),
        ])
        if (!controller.signal.aborted) {
          setFriends(data)
          setOutgoingRequestIds(reqs.outgoing.map((r) => r.id))
          setIncomingRequestIds(reqs.incoming.map((r) => r.id))
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setFriendsError(err instanceof Error ? err.message : 'Failed to load friends.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsFriendsLoading(false)
        }
      }
    }

    loadFriends()

    return () => controller.abort()
  }, [eventId])

  async function handleAddFriend(userId: string) {
    if (
      !currentUserId ||
      userId === currentUserId ||
      addingFriendId !== null ||
      isFriendsLoading ||
      friendsError ||
      friends.some((friend) => friend.id === userId)
    )
      return

    setAddingFriendId(userId)
    setActionError('')

    try {
      const res = await addFriend(userId)

      const [updatedFriends, updatedReqs] = await Promise.all([
        listFriends(undefined, eventId),
        listFriendRequests().catch(() => ({ incoming: [], outgoing: [] })),
      ])
      setFriends(updatedFriends)
      setOutgoingRequestIds(updatedReqs.outgoing.map((r) => r.id))
      setIncomingRequestIds(updatedReqs.incoming.map((r) => r.id))
      showToast({
        message:
          res.friendship_status === 'friends'
            ? 'You are now friends!'
            : 'Friend request sent!',
        variant: 'success',
      })
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to send friend request.')
    } finally {
      setAddingFriendId(null)
    }
  }

  function handleApply() {
    if (!event || !canApply || isApplying) return
    setApplyError('')
    setIsApplyTicketOpen(true)
  }

  async function handleConfirmTicketApply() {
    if (!event || !canApply || isApplying) return

    setIsApplying(true)
    setApplyError('')

    try {
      await applyToEvent(event.id)
      showToast({ message: 'Join request sent!', variant: 'success' })
      setRefreshKey((previous) => previous + 1)
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 409) {
        setRefreshKey((previous) => previous + 1)
      }
      throw err
    } finally {
      setIsApplying(false)
    }
  }

  return (
    <main className="mt-2 w-full px-2 pb-2">
      <div
        className="relative isolate flex min-h-[98dvh] flex-col
  overflow-hidden rounded-4xl border border-ac-border
  bg-ac-background pt-24 pb-2 px-2 xl:h-[98dvh]"
      >
        <div className="hero-rings" aria-hidden="true" />

        <div
          className="flex min-h-0 flex-1 flex-col
          rounded-4xl border border-ac-border/60 bg-ac-surface/65 p-2 gap-4 sm:p-4"
        >
          {isLoading ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3">
              <LoadingSpinner size={36} className="text-ac-primary-strong" />

              <p className="text-sm text-ac-muted">Loading event details...</p>
            </div>
          ) : error ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
              <AlertCircle size={36} className="text-ac-danger" />

              <h3 className="text-lg text-ac-text-strong">Unable to load event details</h3>

              <p className="text-sm text-ac-muted">{error}</p>

              {eventId && (
                <Button onClick={refreshEventData} className="mt-2">
                  Try again
                </Button>
              )}
            </div>
          ) : event ? (
            <>
              <EventDetailsHeader
                isCreator={event.is_creator}
                applicationStatus={event.my_application_status}
                canEditEvent={canEditEvent}
                canCancelEvent={canCancelEvent}
                isCancellingEvent={isCancellingEvent}
                isProcessingApplication={processingApplicationId !== null}
                onCancelEvent={handleCancelEvent}
                canCancelRequest={canCancelRequest}
                canLeaveEvent={canLeaveEvent}
                isWithdrawing={isWithdrawing}
                onWithdrawApplication={handleWithdrawApplication}
                canInviteFriends={canInviteFriends}
                onInviteFriends={() => setIsInviteModalOpen(true)}
                canApply={canApply}
                isApplying={isApplying}
                onApply={handleApply}
                isSaved={Boolean(event.is_saved)}
                isSaving={isSavingEvent}
                onToggleSave={handleToggleSaveEvent}
                onShare={() => setIsShareOpen(true)}
                onReport={() => setIsReportOpen(true)}
                canWaitlist={canWaitlist}
                waitlistPosition={event.my_waitlist_position ?? null}
                isUpdatingWaitlist={isUpdatingWaitlist}
                onToggleWaitlist={handleToggleWaitlist}
                eventId={event.id}
              />
              {applyError && (
                <p role="alert" className="px-4 text-sm text-ac-danger">
                  {applyError}
                </p>
              )}
              <div
                className="grid grid-cols-1 items-start gap-4
                xl:min-h-0 xl:flex-1 xl:grid-cols-2 xl:items-stretch"
              >
                {/* Left panel */}
                <EventDetailsCard
                  event={event}
                  isCreator={event.is_creator}
                  applicationStatus={event.my_application_status}
                  now={now}
                />

                <EventParticipantsPanel
                  acceptedCount={event.accepted_count}
                  members={event.accepted_members}
                  isCreator={event.is_creator}
                  neededPeople={event.needed_people}
                  pendingRequests={pendingRequests}
                  isRequestsLoading={isRequestsLoading}
                  requestsError={requestsError}
                  processingApplicationId={processingApplicationId}
                  actionError={actionError}
                  onApplicationDecision={handleApplicationDecision}
                  acceptedApplications={acceptedApplications}
                  canAcceptApplications={canAcceptApplications}
                  isCancellingEvent={isCancellingEvent}
                  canManageParticipants={canManageParticipants}
                  friends={friends}
                  outgoingRequestIds={outgoingRequestIds}
                  incomingRequestIds={incomingRequestIds}
                  isFriendsLoading={isFriendsLoading}
                  friendsError={friendsError}
                  currentUserId={currentUserId}
                  addingFriendId={addingFriendId}
                  onAddFriend={handleAddFriend}
                  waitlistCount={event.waitlist_count ?? 0}
                />
              </div>
            </>
          ) : null}
        </div>
      </div>
      {eventId && (
        <InviteFriendsModal
          isOpen={isInviteModalOpen}
          onClose={() => setIsInviteModalOpen(false)}
          eventId={eventId}
          friends={invitableFriends}
          isFriendsLoading={isFriendsLoading}
          friendsError={friendsError}
          canInvite={canInviteFriends}
        />
      )}
      <JoinEventTicketModal
        event={isApplyTicketOpen && event ? event : null}
        onClose={() => setIsApplyTicketOpen(false)}
        onConfirmJoin={handleConfirmTicketApply}
      />
      {event && (
        <>
          <ShareEventModal
            isOpen={isShareOpen}
            eventId={event.id}
            title={event.title}
            onClose={() => setIsShareOpen(false)}
          />
          <ReportModal
            isOpen={isReportOpen}
            targetType="event"
            targetId={event.id}
            targetLabel={event.title}
            onClose={() => setIsReportOpen(false)}
          />
        </>
      )}
      <ConfirmModal
        isOpen={confirmAction !== null}
        title={
          confirmAction === 'cancel-event'
            ? 'Cancel this event?'
            : canCancelRequest
              ? 'Cancel join request?'
              : 'Leave this event?'
        }
        message={
          confirmAction === 'cancel-event'
            ? 'Are you sure you want to cancel this event? This action cannot be undone.'
            : canCancelRequest
              ? 'Are you sure you want to cancel your request to join this event?'
              : 'Are you sure you want to leave this event?'
        }
        confirmLabel={
          confirmAction === 'cancel-event'
            ? 'Cancel event'
            : canCancelRequest
              ? 'Cancel request'
              : 'Leave event'
        }
        isLoading={isCancellingEvent || isWithdrawing}
        onConfirm={() => {
          if (confirmAction === 'cancel-event') {
            void confirmCancelEvent()
          } else if (confirmAction === 'withdraw') {
            void confirmWithdrawApplication()
          }
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </main>
  )
}
