import type { EventDetails } from '../../events/types/event.types'
import MessageInput from './MessageInput'
import { useState, useEffect, useRef, useLayoutEffect } from 'react'
import { ArrowDown, BarChart3, Eye } from 'lucide-react'
import type { ChatMessage, UnreadSnapshot } from '../types/chat.types'
import { getChatMessages, markChatAsRead, listChatRooms } from '../api/chat.api'
import MessageList from './MessageList'
import RoomPollsPanel from './RoomPollsPanel'
import ReportModal from '../../events/components/ReportModal'
import { useWebSocket } from '../../../shared/realtime/useWebSocket'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'
import type { ProfilePreviewUser } from '../../profiles/components/UserProfileModal'

type ChatPanelProps = {
  creator: EventDetails['creator']
  roomId: string
  onSelectProfile: (user: ProfilePreviewUser) => void
}

export default function ChatPanel({ creator, roomId, onSelectProfile }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const messagesContainerRef = useRef<HTMLDivElement>(null)
  const previousScrollRef = useRef<{
    height: number
    top: number
  } | null>(null)

  const isNearBottomRef = useRef(true)
  const [showJumpToLatest, setShowJumpToLatest] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [nextBeforeId, setNextBeforeId] = useState<number | null>(null)
  const [isLoadingOlder, setIsLoadingOlder] = useState(false)
  const [paginationError, setPaginationError] = useState('')
  const [initialUnread, setInitialUnread] = useState<UnreadSnapshot | null>(null)
  const [isReadOnly, setIsReadOnly] = useState(true)
  const { subscribe, send, isConnected } = useWebSocket()
  const [sendError, setSendError] = useState('')
  const [showPolls, setShowPolls] = useState(false)
  const [reportMessage, setReportMessage] = useState<{ id: number; preview: string } | null>(null)

  const latestMessageId = messages[messages.length - 1]?.id

  useEffect(() => {
    const controller = new AbortController()

    async function loadMessages() {
      try {
        const [data, rooms] = await Promise.all([
          getChatMessages(roomId, undefined, controller.signal),
          listChatRooms(controller.signal),
        ])

        if (!controller.signal.aborted) {
          setMessages((previous) => {
            const combined = new Map<number, ChatMessage>()

            data.messages.forEach((message) => {
              combined.set(message.id, message)
            })

            previous.forEach((message) => {
              combined.set(message.id, message)
            })

            return [...combined.values()].sort((a, b) => a.id - b.id)
          })
          setHasMore(data.has_more)
          setNextBeforeId(data.next_before_id)

          const room = rooms.find((room) => room.id === roomId)

          if (!room) {
            throw new Error('Chat room is not available.')
          }

          setIsReadOnly(room.read_only)

          setInitialUnread({
            count: room.unread_count,
            lastReadId: room.last_read_message_id,
          })
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load messages.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadMessages()

    return () => controller.abort()
  }, [roomId])

  useEffect(() => {
    const unsubscribe = subscribe((event) => {
      if (event.event === 'error') {
        const data = event.data as {
          code: string
          message: string
        } | null

        setSendError(data?.message || 'Unable to send message.')
        return
      }

      if (event.event !== 'room.message') return

      const data = event.data as { message?: ChatMessage } | null
      const message = data?.message

      if (!message || message.room_id !== roomId) return

      setMessages((previous) => {
        if (previous.some((item) => item.id === message.id)) {
          return previous
        }

        return [...previous, message].sort((a, b) => a.id - b.id)
      })
    })

    return unsubscribe
  }, [subscribe, roomId])

  function handleSendMessage(content: string): boolean {
    if (isReadOnly) return false

    setSendError('')

    return send({
      event: 'room.message',
      data: {
        room_id: roomId,
        content,
      },
    })
  }

  useLayoutEffect(() => {
    const container = messagesContainerRef.current

    if (!container || isLoading) return

    const previousScroll = previousScrollRef.current

    if (previousScroll) {
      container.scrollTop = previousScroll.top + container.scrollHeight - previousScroll.height

      previousScrollRef.current = null
      return
    }

    if (isNearBottomRef.current) {
      container.scrollTop = container.scrollHeight
    }
  }, [messages, isLoading])

  useEffect(() => {
    if (isLoading || error || !initialUnread || latestMessageId === undefined) return

    const messageId = latestMessageId

    async function markMessagesAsRead() {
      if (document.visibilityState !== 'visible') return

      try {
        await markChatAsRead(roomId, messageId)
      } catch (err) {
        console.error('Failed to mark messages as read:', err)
      }
    }

    markMessagesAsRead()

    document.addEventListener('visibilitychange', markMessagesAsRead)

    return () => {
      document.removeEventListener('visibilitychange', markMessagesAsRead)
    }
  }, [roomId, latestMessageId, isLoading, error, initialUnread])

  async function loadOlderMessages() {
    if (!hasMore || isLoadingOlder || nextBeforeId === null) return

    setIsLoadingOlder(true)
    setPaginationError('')

    try {
      const data = await getChatMessages(roomId, nextBeforeId)

      const container = messagesContainerRef.current

      if (container) {
        previousScrollRef.current = {
          height: container.scrollHeight,
          top: container.scrollTop,
        }
      }

      setMessages((previous) => {
        const combined = new Map<number, ChatMessage>()

        data.messages.forEach((message) => {
          combined.set(message.id, message)
        })

        previous.forEach((message) => {
          combined.set(message.id, message)
        })

        return [...combined.values()].sort((a, b) => a.id - b.id)
      })

      setHasMore(data.has_more)
      setNextBeforeId(data.next_before_id)
    } catch (err) {
      setPaginationError(err instanceof Error ? err.message : 'Failed to load older messages.')
    } finally {
      setIsLoadingOlder(false)
    }
  }

  return (
    <section className="flex h-[70dvh] min-h-0 min-w-0 flex-col overflow-hidden rounded-4xl border border-ac-border bg-ac-surface-elevated xl:h-full">
      <div className="shrink-0 border-b border-ac-border">
        <div className="ml-4 flex min-h-[96px] items-center gap-5 px-4 py-6">
          <button
            type="button"
            onClick={() =>
              onSelectProfile({
                ...creator,
                roleLabel: 'Creator',
              })
            }
            aria-label={`View ${creator.display_name}'s profile`}
            className="group flex min-w-0 flex-1 cursor-pointer items-center gap-4 rounded-2xl p-1 -m-1 text-left transition-colors hover:bg-ac-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong"
          >
            <div className="relative w-fit shrink-0 rounded-full ring-2 ring-transparent transition-all group-hover:ring-ac-primary">
              {creator.avatar_url ? (
                <img
                  src={resolveImageUrl(creator.avatar_url)}
                  alt={creator.display_name}
                  className="size-12 shrink-0 rounded-full object-cover"
                />
              ) : (
                <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-ac-secondary text-ac-text-strong">
                  {creator.display_name.charAt(0).toUpperCase()}
                </div>
              )}

              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 grid place-items-center rounded-full bg-ac-overlay text-white opacity-0 transition-opacity group-hover:opacity-100"
              >
                <Eye size={16} />
              </span>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-xl font-normal text-ac-text-strong transition-colors group-hover:text-ac-primary-strong">
                  {creator.display_name}'s event group
                </h2>
                <span className="hidden shrink-0 rounded-full bg-ac-secondary px-2 py-0.5 text-[11px] font-medium text-ac-primary-strong opacity-0 transition-opacity group-hover:opacity-100 sm:inline-block">
                  View profile
                </span>
              </div>

              <p className="text-sm text-ac-muted">Creator</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => setShowPolls((prev) => !prev)}
            className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
              showPolls
                ? 'border-ac-primary-strong bg-ac-secondary text-ac-text-strong'
                : 'border-ac-border bg-ac-surface text-ac-text hover:bg-ac-hover'
            }`}
          >
            <BarChart3 size={13} aria-hidden="true" />
            Polls
          </button>
          <span
            role="status"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              isConnected
                ? 'border-emerald-300/70 bg-emerald-50 text-ac-success dark:border-emerald-900/60 dark:bg-emerald-950/40'
                : 'border-amber-300/70 bg-amber-50 text-ac-warning dark:border-amber-900/60 dark:bg-amber-950/40'
            }`}
          >
            <span
              className={`size-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-amber-500'}`}
              aria-hidden="true"
            />
            {isConnected ? 'Live' : 'Reconnecting…'}
          </span>
        </div>
      </div>
      {showPolls && (
        <RoomPollsPanel
          roomId={roomId}
          isReadOnly={isReadOnly}
          onClose={() => setShowPolls(false)}
        />
      )}
      {/* Message history */}
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={messagesContainerRef}
          onScroll={(e) => {
            const container = e.currentTarget
            const nearBottom =
              container.scrollHeight - container.scrollTop - container.clientHeight < 50

            isNearBottomRef.current = nearBottom
            setShowJumpToLatest(!nearBottom)
          }}
          className="custom-scrollbar flex min-h-0 flex-1 flex-col overflow-y-auto p-4 [overflow-anchor:none]"
        >
          {!isLoading && !error && hasMore && (
            <div className="mb-4 flex shrink-0 flex-col items-center gap-2">
              <button
                type="button"
                onClick={loadOlderMessages}
                disabled={isLoadingOlder}
                className="cursor-pointer rounded-full border border-ac-border-strong bg-ac-surface px-4 py-2 text-sm text-ac-primary-strong transition-colors hover:bg-ac-secondary disabled:opacity-50"
              >
                {isLoadingOlder ? 'Loading...' : 'Load older messages'}
              </button>

              {paginationError && <p className="text-sm text-ac-danger">{paginationError}</p>}
            </div>
          )}
          {isLoading ? (
            <p className="m-auto text-sm text-ac-muted">Loading messages...</p>
          ) : error ? (
            <p className="m-auto text-sm text-ac-danger">{error}</p>
          ) : (
            <MessageList
              messages={messages}
              creatorId={creator.id}
              initialUnread={initialUnread}
              onSelectProfile={onSelectProfile}
              onReportMessage={(msg) =>
                setReportMessage({ id: msg.id, preview: msg.content.slice(0, 100) })
              }
            />
          )}
        </div>
        {showJumpToLatest && !isLoading && !error && messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              const container = messagesContainerRef.current
              if (!container) return
              container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' })
              isNearBottomRef.current = true
              setShowJumpToLatest(false)
            }}
            className="absolute right-5 bottom-4 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-ac-border-strong bg-ac-surface-elevated/95 px-3.5 py-2 text-xs font-medium text-ac-primary-strong shadow-md transition-colors hover:bg-ac-secondary"
          >
            <ArrowDown size={14} aria-hidden="true" />
            Jump to latest
          </button>
        )}
      </div>
      {sendError && (
        <p role="alert" className="shrink-0 px-4 text-sm text-ac-danger">
          {sendError}
        </p>
      )}
      {!isLoading &&
        !error &&
        (isReadOnly ? (
          <div className="shrink-0 p-4">
            <p className="rounded-2xl border border-ac-border bg-ac-surface p-4 text-center text-sm text-ac-muted">
              This group chat is read-only. You can no longer send messages.
            </p>
          </div>
        ) : (
          <MessageInput onSend={handleSendMessage} isConnected={isConnected} />
        ))}
      {reportMessage && (
        <ReportModal
          isOpen
          targetType="message"
          targetId={String(reportMessage.id)}
          targetLabel={reportMessage.preview}
          onClose={() => setReportMessage(null)}
        />
      )}
    </section>
  )
}
