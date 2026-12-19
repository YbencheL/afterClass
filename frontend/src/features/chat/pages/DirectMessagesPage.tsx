import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { MessageCircle, Send } from 'lucide-react'
import {
  listDmConversations,
  listDmMessages,
  markDmRead,
  openDmConversation,
  sendDmMessage,
  type DirectConversationSummary,
  type DirectMessageItem,
} from '../../events/api/features.api'
import { listFriends } from '../../friends/api/friends.api'
import type { Friend } from '../../friends/types/friend.types'
import { useAuth } from '../../auth/hooks/useAuth'
import { useWebSocket } from '../../../shared/realtime/useWebSocket'
import Avatar from '../../../shared/ui/Avatar'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import EmptyState from '../../../shared/ui/EmptyState'
import '../../landing/landing.css'

export default function DirectMessagesPage() {
  const { friendId } = useParams<{ friendId?: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { subscribe } = useWebSocket()

  const [conversations, setConversations] = useState<DirectConversationSummary[]>([])
  const [friends, setFriends] = useState<Friend[]>([])
  const [activeConvId, setActiveConvId] = useState<string | null>(null)
  const [messages, setMessages] = useState<DirectMessageItem[]>([])
  const [draft, setDraft] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const [convs, friendList] = await Promise.all([
          listDmConversations(controller.signal),
          listFriends(controller.signal),
        ])
        if (controller.signal.aborted) return

        setConversations(convs)
        setFriends(friendList)

        if (friendId) {
          const opened = await openDmConversation(friendId)
          if (controller.signal.aborted) return
          setActiveConvId(opened.id)
          setConversations((prev) =>
            prev.some((item) => item.id === opened.id)
              ? prev
              : [{ ...opened, last_message: null }, ...prev],
          )
        } else if (convs.length > 0) {
          setActiveConvId((prev) => prev ?? convs[0].id)
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load messages.')
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    void load()
    return () => controller.abort()
  }, [friendId])

  useEffect(() => {
    if (!activeConvId) return
    const controller = new AbortController()

    async function loadMessages() {
      setIsLoadingMessages(true)
      try {
        const list = await listDmMessages(activeConvId!, controller.signal)
        if (!controller.signal.aborted) {
          setMessages(list)
          window.dispatchEvent(new Event('afterclass:dm-read'))
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load conversation.')
        }
      } finally {
        if (!controller.signal.aborted) setIsLoadingMessages(false)
      }
    }

    void loadMessages()
    return () => controller.abort()
  }, [activeConvId])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    return subscribe((payload) => {
      if (payload.event !== 'dm.message') return
      const data = payload.data as { message?: DirectMessageItem } | null
      const incoming = data?.message
      if (!incoming) return

      setMessages((prev) => {
        if (incoming.conversation_id !== activeConvId) return prev
        if (prev.some((m) => m.id === incoming.id)) return prev
        return [...prev, incoming]
      })

      if (incoming.conversation_id === activeConvId && incoming.sender_id !== user?.id) {
        void markDmRead(activeConvId).then(() => {
          window.dispatchEvent(new Event('afterclass:dm-read'))
        })
      }

      setConversations((prev) => {
        const exists = prev.some((c) => c.id === incoming.conversation_id)
        if (!exists) return prev
        return prev
          .map((c) =>
            c.id === incoming.conversation_id
              ? {
                  ...c,
                  updated_at: incoming.created_at,
                  last_message: {
                    id: incoming.id,
                    sender_id: incoming.sender_id,
                    content: incoming.content,
                    created_at: incoming.created_at,
                  },
                }
              : c,
          )
          .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      })
    })
  }, [subscribe, activeConvId, user?.id])

  async function handleSelectFriend(targetFriendId: string) {
    setError('')
    try {
      const opened = await openDmConversation(targetFriendId)
      setConversations((prev) =>
        prev.some((item) => item.id === opened.id)
          ? prev
          : [{ ...opened, last_message: null }, ...prev],
      )
      setActiveConvId(opened.id)
      navigate(`/messages/${targetFriendId}`, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start conversation.')
    }
  }

  async function handleSend(e: FormEvent) {
    e.preventDefault()
    const content = draft.trim()
    if (!content || !activeConvId || isSending) return

    setIsSending(true)
    setError('')
    try {
      const sent = await sendDmMessage(activeConvId, content)
      setDraft('')
      setMessages((prev) => (prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.')
    } finally {
      setIsSending(false)
    }
  }

  const activeConversation = conversations.find((c) => c.id === activeConvId) ?? null
  const unstartedFriends = friends.filter(
    (friend) => !conversations.some((conv) => conv.peer.id === friend.id),
  )

  return (
    <main className="mt-2 w-full px-2 pb-2">
      <div className="relative isolate flex h-[98dvh] flex-col overflow-hidden rounded-4xl border border-[#e0d9ee] bg-ac-background px-2 pt-24 pb-2">
        <div className="hero-rings" aria-hidden="true" />

        <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 rounded-4xl bg-white/55 p-3 sm:p-4">
          <div className="flex items-center justify-between px-2">
            <h1 className="text-2xl font-normal text-[#222222] sm:text-3xl">Messages</h1>
            <Link
              to="/friends"
              className="rounded-full border border-[#cfc2ee] bg-white px-4 py-1.5 text-xs font-medium text-[#4b3280] transition-colors hover:bg-[#f2edfc]"
            >
              Manage friends
            </Link>
          </div>

          {isLoading ? (
            <div className="flex flex-1 items-center justify-center">
              <LoadingSpinner size={36} className="text-[#9281C4]" />
            </div>
          ) : (
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-[290px_minmax(0,1fr)]">
              {/* Conversations sidebar */}
              <aside className="custom-scrollbar flex min-h-0 flex-col gap-2 overflow-y-auto rounded-3xl bg-white p-3">
                <p className="px-2 text-xs font-medium text-[#777777]">Conversations</p>

                {conversations.map((conv) => {
                  const isActive = conv.id === activeConvId
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => {
                        setActiveConvId(conv.id)
                        navigate(`/messages/${conv.peer.id}`, { replace: true })
                      }}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl p-2.5 text-left transition-colors ${
                        isActive ? 'bg-[#e8e1fa]' : 'hover:bg-[#f6f3fd]'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <Avatar src={conv.peer.avatar_url} name={conv.peer.display_name} size="sm" />
                        <span
                          className={`absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-white ${
                            conv.peer.is_online ? 'bg-green-500' : 'bg-gray-400'
                          }`}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-[#222222]">
                          {conv.peer.display_name}
                        </p>
                        <p className="truncate text-xs text-[#777777]">
                          {conv.last_message?.content || 'Say hello!'}
                        </p>
                      </div>
                    </button>
                  )
                })}

                {unstartedFriends.length > 0 && (
                  <>
                    <div className="my-2 border-t border-[#ece6f7]" />
                    <p className="px-2 text-xs font-medium text-[#777777]">Start a chat</p>
                    {unstartedFriends.map((friend) => (
                      <button
                        key={friend.id}
                        type="button"
                        onClick={() => void handleSelectFriend(friend.id)}
                        className="flex w-full cursor-pointer items-center gap-3 rounded-2xl p-2.5 text-left transition-colors hover:bg-[#f6f3fd]"
                      >
                        <Avatar src={friend.avatar_url} name={friend.display_name} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-[#333333]">{friend.display_name}</p>
                          <p className="truncate text-xs text-[#777777]">@{friend.username}</p>
                        </div>
                      </button>
                    ))}
                  </>
                )}

                {conversations.length === 0 && friends.length === 0 && (
                  <p className="px-2 py-8 text-center text-xs text-[#777777]">
                    Add friends first to start private chats.
                  </p>
                )}
              </aside>

              {/* Active conversation pane */}
              <section className="flex min-h-0 flex-col overflow-hidden rounded-3xl bg-white">
                {!activeConversation ? (
                  <div className="flex flex-1 items-center justify-center p-6">
                    <EmptyState
                      icon={MessageCircle}
                      title="Select a conversation"
                      message="Pick a friend on the left to start chatting privately."
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex shrink-0 items-center gap-3 border-b border-[#ece6f7] px-5 py-4">
                      <Avatar
                        src={activeConversation.peer.avatar_url}
                        name={activeConversation.peer.display_name}
                        size="sm"
                      />
                      <div>
                        <p className="font-medium text-[#222222]">
                          {activeConversation.peer.display_name}
                        </p>
                        <p className="text-xs text-[#777777]">
                          {activeConversation.peer.is_online ? 'Online' : 'Offline'}
                        </p>
                      </div>
                    </div>

                    <div className="custom-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
                      {isLoadingMessages ? (
                        <div className="m-auto">
                          <LoadingSpinner size={28} className="text-[#9281C4]" />
                        </div>
                      ) : messages.length === 0 ? (
                        <p className="m-auto text-sm text-[#777777]">
                          No messages yet. Say hi to {activeConversation.peer.display_name}!
                        </p>
                      ) : (
                        messages.map((msg) => {
                          const isOwn = msg.sender_id === user?.id
                          return (
                            <div
                              key={msg.id}
                              className={`flex flex-col gap-1 ${isOwn ? 'items-end' : 'items-start'}`}
                            >
                              <div
                                className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm sm:max-w-[65%] ${
                                  isOwn
                                    ? 'bg-[#e6defb] text-[#2b1f48]'
                                    : 'border border-[#e5e1ed] bg-[#f6f4fb] text-[#333333]'
                                }`}
                              >
                                <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                                  {msg.content}
                                </p>
                              </div>
                              <span className="px-1 text-[10px] text-[#999999]">
                                {new Date(msg.created_at).toLocaleTimeString('en-GB', {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          )
                        })
                      )}
                      <div ref={endRef} />
                    </div>

                    {error && (
                      <p role="alert" className="px-4 pb-1 text-xs text-red-500">
                        {error}
                      </p>
                    )}

                    <form
                      onSubmit={handleSend}
                      className="flex shrink-0 items-center gap-2 border-t border-[#ece6f7] p-3"
                    >
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder="Type a message..."
                        maxLength={2000}
                        className="min-w-0 flex-1 rounded-full border border-[#dfd8f0] bg-[#faf9fd] px-4 py-2.5 text-sm outline-none focus:border-[#908AE0]"
                      />
                      <button
                        type="submit"
                        disabled={!draft.trim() || isSending}
                        aria-label="Send message"
                        className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-[#908AE0] text-white transition-colors hover:bg-[#7d76d6] disabled:opacity-50"
                      >
                        <Send size={17} />
                      </button>
                    </form>
                  </>
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
