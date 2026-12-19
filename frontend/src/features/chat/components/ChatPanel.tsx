import type { EventDetails } from '../../events/types/event.types'
import MessageInput from './MessageInput'
import { useState, useEffect, useRef, useLayoutEffect } from 'react'
import { ArrowDown } from 'lucide-react'
import type { ChatMessage, UnreadSnapshot } from '../types/chat.types'
import { getChatMessages, markChatAsRead, listChatRooms } from '../api/chat.api'
import MessageList from './MessageList'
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
    <section className="flex h-[70dvh] min-h-0 min-w-0 flex-col overflow-hidden rounded-4xl bg-[#fff] xl:h-full">
      <div className="shrink-0 border-b-[1px] border-[#D9D9D9]">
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
            className="group flex min-w-0 flex-1 cursor-pointer items-center gap-4 rounded-2xl p-1 -m-1 text-left transition-colors hover:bg-[#f5f3fc]"
          >
            {creator.avatar_url ? (
              <img
                src={resolveImageUrl(creator.avatar_url)}
                alt={creator.display_name}
                className="size-12 shrink-0 rounded-full object-cover ring-2 ring-transparent transition-all group-hover:ring-[#b7a5e4]"
              />
            ) : (
              <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#ebe7ff] ring-2 ring-transparent transition-all group-hover:ring-[#b7a5e4]">
                {creator.display_name.charAt(0).toUpperCase()}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <h2 className="truncate text-xl font-normal group-hover:underline">
                {creator.display_name}'s event group
              </h2>

              <p className="text-sm text-[#777777]">Creator</p>
            </div>
          </button>
          <span
            role="status"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
              isConnected
                ? 'border-green-200 bg-green-50 text-green-700'
                : 'border-amber-200 bg-amber-50 text-amber-800'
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
                className="cursor-pointer rounded-full border border-[#C8BCEC] bg-[#F8F7FD] px-4 py-2 text-sm text-[#81719F] transition-colors hover:bg-[#EEEAF9] disabled:opacity-50"
              >
                {isLoadingOlder ? 'Loading...' : 'Load older messages'}
              </button>

              {paginationError && <p className="text-sm text-red-500">{paginationError}</p>}
            </div>
          )}
          {isLoading ? (
            <p className="m-auto text-sm text-[#777777]">Loading messages...</p>
          ) : error ? (
            <p className="m-auto text-sm text-red-500">{error}</p>
          ) : (
            <MessageList
              messages={messages}
              creatorId={creator.id}
              initialUnread={initialUnread}
              onSelectProfile={onSelectProfile}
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
            className="absolute right-5 bottom-4 z-10 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#C8BCEC] bg-white/95 px-3.5 py-2 text-xs font-medium text-[#584189] shadow-md transition-colors hover:bg-[#F3EFFC]"
          >
            <ArrowDown size={14} aria-hidden="true" />
            Jump to latest
          </button>
        )}
      </div>
      {sendError && (
        <p role="alert" className="shrink-0 px-4 text-sm text-red-500">
          {sendError}
        </p>
      )}
      {!isLoading &&
        !error &&
        (isReadOnly ? (
          <div className="shrink-0 p-4">
            <p className="rounded-2xl border border-[#DFE4F6] bg-[#F8F7FD] p-4 text-center text-sm text-[#777777]">
              This group chat is read-only. You can no longer send messages.
            </p>
          </div>
        ) : (
          <MessageInput onSend={handleSendMessage} isConnected={isConnected} />
        ))}
    </section>
  )
}
