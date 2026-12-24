import { useNavigate, useParams } from 'react-router'
import { useEffect, useState } from 'react'
import { getEventDetails } from '../../events/api/events.api'
import type { EventDetails } from '../../events/types/event.types'
import { ChevronLeft, AlertCircle, LockKeyhole } from 'lucide-react'
import ChatPanel from '../components/ChatPanel'
import GroupMembersPanel from '../components/GroupMembersPanel'
import { useWebSocket } from '../../../shared/realtime/useWebSocket'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import UserProfileModal, {
  type ProfilePreviewUser,
} from '../../profiles/components/UserProfileModal'

export default function GroupChatPage() {
  const { eventId } = useParams()

  return <GroupChatContent key={eventId} eventId={eventId} />
}

type GroupChatFeedbackProps = {
  title: string
  message?: string
  type?: 'loading' | 'error' | 'access'
}

function GroupChatFeedback({ title, message, type = 'error' }: GroupChatFeedbackProps) {
  return (
    <main className="mt-2 w-full px-2 pb-2">
      <div
        className="relative isolate flex min-h-[98dvh]
        flex-col overflow-hidden rounded-4xl
        border border-ac-border bg-ac-background
        pt-[90px] pb-2 px-2"
      >
        <div className="hero-rings" aria-hidden="true" />

        <div
          role={type === 'loading' ? 'status' : 'alert'}
          className="flex flex-1 flex-col items-center
          justify-center gap-3 rounded-4xl
          border border-ac-border bg-ac-surface/75 p-6 text-center"
        >
          {type === 'loading' ? (
            <LoadingSpinner size={40} className="text-ac-primary-strong" />
          ) : type === 'access' ? (
            <LockKeyhole size={40} className="text-ac-primary-strong" />
          ) : (
            <AlertCircle size={40} className="text-ac-danger" />
          )}

          <h2 className="text-xl text-ac-text-strong sm:text-2xl">{title}</h2>

          {message && <p className="max-w-md text-sm text-ac-muted">{message}</p>}
        </div>
      </div>
    </main>
  )
}

function GroupChatContent({ eventId }: { eventId: string | undefined }) {
  const navigate = useNavigate()

  const [event, setEvent] = useState<EventDetails | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshKey, setRefreshKey] = useState(0)
  const [selectedProfile, setSelectedProfile] = useState<ProfilePreviewUser | null>(null)
  const { subscribe } = useWebSocket()

  useEffect(() => {
    if (!eventId) return

    const controller = new AbortController()

    async function loadEventDetails(id: string) {
      try {
        const data = await getEventDetails(id, controller.signal)

        if (!controller.signal.aborted) {
          setEvent(data)
          setError('')
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load event details.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadEventDetails(eventId)

    return () => controller.abort()
  }, [eventId, refreshKey])

  useEffect(() => {
    const unsubscribe = subscribe((message) => {
      if (message.event !== 'room.member_removed') return

      const data = message.data as {
        room_id: string
        event_id: string
        reason: string
      } | null

      if (data?.event_id !== eventId) return

      navigate(`/events/${eventId}`, { replace: true })
    })

    return unsubscribe
  }, [subscribe, eventId, navigate])

  const roomId = event?.room_id

  useEffect(() => {
    if (!roomId) return

    const unsubscribe = subscribe((event) => {
      if (event.event !== 'room.message') return

      const data = event.data as {
        message?: {
          room_id: string
          type: string
        }
      } | null

      const message = data?.message

      if (message?.room_id === roomId && message.type === 'system') {
        setRefreshKey((previous) => previous + 1)
      }
    })

    return unsubscribe
  }, [subscribe, roomId])

  const canAccessChat = event?.is_creator === true || event?.my_application_status === 'accepted'

  if (!eventId) {
    return <GroupChatFeedback title="Missing event ID" message="No event was specified." />
  }

  if (isLoading) {
    return (
      <GroupChatFeedback
        type="loading"
        title="Loading group chat..."
        message="Please wait while we load your conversation."
      />
    )
  }

  if (error) {
    return <GroupChatFeedback title="Unable to load group chat" message={error} />
  }

  if (!event) {
    return (
      <GroupChatFeedback
        title="Event not found"
        message="The requested event could not be found."
      />
    )
  }

  if (!canAccessChat) {
    return (
      <GroupChatFeedback
        type="access"
        title="Access denied"
        message="You do not have access to this group chat."
      />
    )
  }

  if (!event.room_id) {
    return (
      <GroupChatFeedback
        title="Chat unavailable"
        message="The chat room is not available for this event."
      />
    )
  }

  return (
    <main className="mt-2 w-full px-2 pb-2">
      <div
        className="relative isolate flex min-h-[98dvh] flex-col
        overflow-hidden rounded-4xl border border-ac-border
        bg-ac-background pt-[90px] pb-2 px-2 xl:h-[98dvh]"
      >
        <div className="hero-rings" aria-hidden="true" />

        <div className="flex items-center gap-5 ml-4 mb-4 shrink-0">
          <button
            type="button"
            aria-label="Go back"
            onClick={() => navigate(`/events/${event.id}`)}
            className="cursor-pointer text-ac-text-strong hover:text-ac-primary-strong transition-colors"
          >
            <ChevronLeft size={30} />
          </button>
          <h1 className="text-xl text-ac-text-strong sm:text-2xl lg:text-3xl">{event.title} group chat</h1>
        </div>
        <div className="flex min-h-0 flex-1 flex-col w-full rounded-4xl border border-ac-border/60 bg-ac-surface/65 p-2">
          <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 xl:grid-cols-[3fr_2fr] xl:auto-rows-fr xl:items-stretch">
            <ChatPanel
              key={event.room_id}
              creator={event.creator}
              roomId={event.room_id}
              onSelectProfile={setSelectedProfile}
            />

            <GroupMembersPanel
              creator={event.creator}
              members={event.accepted_members}
              onSelectProfile={setSelectedProfile}
            />
          </div>
        </div>
      </div>

      {selectedProfile && (
        <UserProfileModal
          key={selectedProfile.id}
          user={selectedProfile}
          onClose={() => setSelectedProfile(null)}
        />
      )}
    </main>
  )
}
