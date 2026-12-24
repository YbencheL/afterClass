import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Check, Inbox, MessageCircle, Search, Send, Trash2, X } from 'lucide-react'
import {
  acceptDmRequest,
  deleteDmRequest,
  listDmConversations,
  listDmMessages,
  markDmRead,
  openDmConversation,
  sendDmMessage,
  type DirectConversationSummary,
  type DirectMessageItem,
} from '../../events/api/features.api'
import { listFriends, searchUsers } from '../../friends/api/friends.api'
import type { Friend, PublicUser } from '../../friends/types/friend.types'
import { useAuth } from '../../auth/hooks/useAuth'
import { useWebSocket } from '../../../shared/realtime/useWebSocket'
import Avatar from '../../../shared/ui/Avatar'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import EmptyState from '../../../shared/ui/EmptyState'
import { useToast } from '../../../shared/ui/useToast'
import UserProfileModal, {
  type ProfilePreviewUser,
} from '../../profiles/components/UserProfileModal'
import '../../landing/landing.css'

type InboxTab = 'chats' | 'requests'

export default function DirectMessagesPage() {
  const { friendId } = useParams<{ friendId?: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { subscribe } = useWebSocket()
  const { showToast } = useToast()

  const [conversations, setConversations] = useState<DirectConversationSummary[]>([])
  const [friends, setFriends] = useState<Friend[]>([])
  const [activeConvId, setActiveConvId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<InboxTab>('chats')
  const [messages, setMessages] = useState<DirectMessageItem[]>([])
  const [draft, setDraft] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState<PublicUser[]>([])
  const [isSearchingUsers, setIsSearchingUsers] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [isHandlingRequest, setIsHandlingRequest] = useState(false)
  const [error, setError] = useState('')
  const [selectedProfile, setSelectedProfile] = useState<ProfilePreviewUser | null>(null)
  const endRef = useRef<HTMLDivElement>(null)

  const refreshConversations = useCallback(async (signal?: AbortSignal) => {
    const convs = await listDmConversations(signal)
    if (!signal?.aborted) {
      setConversations(convs)
    }
    return convs
  }, [])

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
          if (opened.is_incoming_request) {
            setActiveTab('requests')
          } else {
            setActiveTab('chats')
          }
          setConversations((prev) =>
            prev.some((item) => item.id === opened.id)
              ? prev.map((item) => (item.id === opened.id ? { ...item, ...opened } : item))
              : [{ ...opened, last_message: null }, ...prev],
          )
        } else if (convs.length > 0) {
          const firstInbox = convs.find((c) => !c.is_incoming_request)
          if (firstInbox) {
            setActiveConvId((prev) => prev ?? firstInbox.id)
          }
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

  function handleSearchChange(value: string) {
    setSearchQuery(value)
    if (!value.trim()) {
      setSearchResults([])
      setIsSearchingUsers(false)
    }
  }

  useEffect(() => {
    const trimmed = searchQuery.trim()
    if (!trimmed) return

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setIsSearchingUsers(true)
      try {
        const found = await searchUsers(trimmed, controller.signal)
        if (!controller.signal.aborted) {
          setSearchResults(found)
        }
      } catch {
        // Keep local filtering responsive even if user search fails
      } finally {
        if (!controller.signal.aborted) {
          setIsSearchingUsers(false)
        }
      }
    }, 200)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [searchQuery])

  useEffect(() => {
    if (!activeConvId) return
    const controller = new AbortController()

    async function loadMessages() {
      setIsLoadingMessages(true)
      try {
        const list = await listDmMessages(activeConvId!, controller.signal)
        if (!controller.signal.aborted) {
          setMessages(list)
          setConversations((prev) =>
            prev.map((c) => (c.id === activeConvId ? { ...c, unread_count: 0 } : c)),
          )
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
      if (payload.event === 'dm.message') {
        const data = payload.data as {
          message?: DirectMessageItem
          conversation?: {
            conversation_id: string
            is_request: boolean
            request_initiator_id: string | null
          }
        } | null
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
          if (!exists) {
            void refreshConversations().catch(() => {})
            return prev
          }
          return prev
            .map((c) => {
              if (c.id !== incoming.conversation_id) return c
              const nextIsRequest = data?.conversation?.is_request ?? c.is_request
              const nextInitiator =
                data?.conversation?.request_initiator_id !== undefined
                  ? data.conversation.request_initiator_id
                  : c.request_initiator_id
              const isIncoming =
                Boolean(nextIsRequest) &&
                Boolean(nextInitiator) &&
                nextInitiator !== user?.id
              const isOutgoing = Boolean(nextIsRequest) && nextInitiator === user?.id
              const unreadIncrement =
                incoming.sender_id !== user?.id && incoming.conversation_id !== activeConvId
                  ? 1
                  : 0
              return {
                ...c,
                updated_at: incoming.created_at,
                is_request: nextIsRequest,
                request_initiator_id: nextInitiator,
                is_incoming_request: isIncoming,
                is_outgoing_request: isOutgoing,
                unread_count: (c.unread_count ?? 0) + unreadIncrement,
                last_message: {
                  id: incoming.id,
                  sender_id: incoming.sender_id,
                  content: incoming.content,
                  created_at: incoming.created_at,
                },
              }
            })
            .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
        })
      } else if (payload.event === 'dm.request_accepted') {
        const data = payload.data as { conversation_id?: string } | null
        if (!data?.conversation_id) return
        setConversations((prev) =>
          prev.map((c) =>
            c.id === data.conversation_id
              ? {
                  ...c,
                  is_request: false,
                  request_initiator_id: null,
                  is_incoming_request: false,
                  is_outgoing_request: false,
                }
              : c,
          ),
        )
        window.dispatchEvent(new Event('afterclass:dm-read'))
      } else if (payload.event === 'dm.request_deleted') {
        const data = payload.data as { conversation_id?: string } | null
        if (!data?.conversation_id) return
        setConversations((prev) => prev.filter((c) => c.id !== data.conversation_id))
        if (activeConvId === data.conversation_id) {
          setActiveConvId(null)
          setMessages([])
          navigate('/messages', { replace: true })
        }
        window.dispatchEvent(new Event('afterclass:dm-read'))
      } else if (payload.event === 'friend.updated') {
        void refreshConversations().catch(() => {})
        void listFriends().then(setFriends).catch(() => {})
      }
    })
  }, [subscribe, activeConvId, user?.id, refreshConversations, navigate])

  async function handleSelectUser(targetUserId: string) {
    setError('')
    try {
      const opened = await openDmConversation(targetUserId)
      setConversations((prev) =>
        prev.some((item) => item.id === opened.id)
          ? prev.map((item) => (item.id === opened.id ? { ...item, ...opened } : item))
          : [{ ...opened, last_message: null }, ...prev],
      )
      setActiveConvId(opened.id)
      setActiveTab(opened.is_incoming_request ? 'requests' : 'chats')
      setSearchQuery('')
      setSearchResults([])
      setIsSearchingUsers(false)
      navigate(`/messages/${targetUserId}`, { replace: true })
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
      setConversations((prev) =>
        prev
          .map((c) => {
            if (c.id !== activeConvId) return c
            // Replying to an incoming message request automatically accepts it!
            const wasIncoming = Boolean(c.is_incoming_request)
            if (wasIncoming) {
              setActiveTab('chats')
            }
            return {
              ...c,
              updated_at: sent.created_at,
              is_request: wasIncoming ? false : c.is_request,
              request_initiator_id: wasIncoming ? null : c.request_initiator_id,
              is_incoming_request: false,
              last_message: {
                id: sent.id,
                sender_id: sent.sender_id,
                content: sent.content,
                created_at: sent.created_at,
              },
            }
          })
          .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()),
      )
      window.dispatchEvent(new Event('afterclass:dm-read'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send message.')
    } finally {
      setIsSending(false)
    }
  }

  async function handleAcceptRequest() {
    if (!activeConvId || isHandlingRequest) return
    setIsHandlingRequest(true)
    setError('')
    try {
      await acceptDmRequest(activeConvId)
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConvId
            ? {
                ...c,
                is_request: false,
                request_initiator_id: null,
                is_incoming_request: false,
                is_outgoing_request: false,
              }
            : c,
        ),
      )
      setActiveTab('chats')
      window.dispatchEvent(new Event('afterclass:dm-read'))
      showToast({ message: 'Message request accepted!', variant: 'success' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to accept request.')
    } finally {
      setIsHandlingRequest(false)
    }
  }

  async function handleDeleteRequest() {
    if (!activeConvId || isHandlingRequest) return
    setIsHandlingRequest(true)
    setError('')
    try {
      await deleteDmRequest(activeConvId)
      setConversations((prev) => prev.filter((c) => c.id !== activeConvId))
      setActiveConvId(null)
      setMessages([])
      navigate('/messages', { replace: true })
      window.dispatchEvent(new Event('afterclass:dm-read'))
      showToast({ message: 'Message request deleted.', variant: 'info' })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete request.')
    } finally {
      setIsHandlingRequest(false)
    }
  }

  const inboxConversations = conversations.filter((c) => !c.is_incoming_request)
  const requestConversations = conversations.filter((c) => c.is_incoming_request)
  const activeConversation = conversations.find((c) => c.id === activeConvId) ?? null

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const visibleList = (activeTab === 'requests' ? requestConversations : inboxConversations).filter(
    (conv) =>
      !normalizedQuery ||
      conv.peer.display_name.toLowerCase().includes(normalizedQuery) ||
      conv.peer.username.toLowerCase().includes(normalizedQuery),
  )

  const unstartedFriends = friends.filter(
    (friend) =>
      !conversations.some((conv) => conv.peer.id === friend.id) &&
      (!normalizedQuery ||
        friend.display_name.toLowerCase().includes(normalizedQuery) ||
        friend.username.toLowerCase().includes(normalizedQuery)),
  )

  const matchingNewUsers = normalizedQuery
    ? searchResults.filter(
        (u) =>
          u.id !== user?.id &&
          !conversations.some((conv) => conv.peer.id === u.id) &&
          !unstartedFriends.some((f) => f.id === u.id),
      )
    : []

  return (
    <main className="mt-2 w-full px-2 pb-2">
      <div className="relative isolate flex h-[98dvh] flex-col overflow-hidden rounded-4xl border border-ac-border bg-ac-background px-2 pt-24 pb-2">
        <div className="hero-rings" aria-hidden="true" />

        <div className="mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col gap-3 rounded-4xl border border-ac-border/60 bg-ac-surface/65 p-3 sm:p-4">
          <div className="flex items-center justify-between px-2">
            <h1 className="text-2xl font-normal text-ac-text-strong sm:text-3xl">Messages</h1>
            <Link
              to="/friends"
              className="rounded-full border border-ac-border-strong bg-ac-surface-elevated px-4 py-1.5 text-xs font-medium text-ac-text-strong transition-colors hover:bg-ac-secondary"
            >
              Manage friends
            </Link>
          </div>

          {isLoading ? (
            <div className="flex flex-1 items-center justify-center">
              <LoadingSpinner size={36} className="text-ac-primary-strong" />
            </div>
          ) : (
            <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-[310px_minmax(0,1fr)]">
              {/* Conversations sidebar */}
              <aside className="flex min-h-0 flex-col overflow-hidden rounded-3xl border border-ac-border bg-ac-surface-elevated p-3">
                {/* Chats / Requests tabs */}
                <div className="mb-3 grid shrink-0 grid-cols-2 gap-1.5 rounded-2xl bg-ac-surface p-1">
                  <button
                    type="button"
                    onClick={() => setActiveTab('chats')}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-medium transition-colors ${
                      activeTab === 'chats'
                        ? 'bg-ac-secondary text-ac-text-strong shadow-xs'
                        : 'text-ac-muted hover:text-ac-text-strong'
                    }`}
                  >
                    Chats
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('requests')}
                    className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-xs font-medium transition-colors ${
                      activeTab === 'requests'
                        ? 'bg-ac-secondary text-ac-text-strong shadow-xs'
                        : 'text-ac-muted hover:text-ac-text-strong'
                    }`}
                  >
                    Requests
                    {requestConversations.length > 0 && (
                      <span className="rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-semibold text-white tabular-nums">
                        {requestConversations.length}
                      </span>
                    )}
                  </button>
                </div>

                {/* Search people / conversations */}
                <div className="mb-3 flex shrink-0 items-center gap-2 rounded-full border border-ac-border bg-ac-input px-3.5 py-2 focus-within:border-ac-primary-strong">
                  <Search size={15} className="shrink-0 text-ac-primary-strong" aria-hidden="true" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder="Search people or chats..."
                    aria-label="Search people or chats"
                    className="w-full min-w-0 bg-transparent text-xs text-ac-text placeholder:text-ac-muted outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => handleSearchChange('')}
                      aria-label="Clear search"
                      className="cursor-pointer text-ac-muted hover:text-ac-text-strong"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                <div className="custom-scrollbar flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5">
                  {activeTab === 'requests' && visibleList.length === 0 && !normalizedQuery && (
                    <div className="flex flex-col items-center gap-2 px-3 py-10 text-center">
                      <Inbox size={26} className="text-ac-primary" aria-hidden="true" />
                      <p className="text-xs font-medium text-ac-text">No message requests</p>
                      <p className="text-[11px] text-ac-muted">
                        Messages from people you aren&apos;t friends with appear here.
                      </p>
                    </div>
                  )}

                  {visibleList.map((conv) => {
                    const isActive = conv.id === activeConvId
                    const unread = conv.unread_count ?? 0
                    return (
                      <button
                        key={conv.id}
                        type="button"
                        onClick={() => {
                          setActiveConvId(conv.id)
                          navigate(`/messages/${conv.peer.id}`, { replace: true })
                        }}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl p-2.5 text-left transition-colors ${
                          isActive ? 'bg-ac-secondary' : 'hover:bg-ac-hover'
                        }`}
                      >
                        <div className="relative shrink-0">
                          <Avatar
                            src={conv.peer.avatar_url}
                            name={conv.peer.display_name}
                            size="sm"
                          />
                          <span
                            className={`absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-ac-surface-elevated ${
                              conv.peer.is_online ? 'bg-green-500' : 'bg-gray-400'
                            }`}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-sm font-medium text-ac-text-strong">
                              {conv.peer.display_name}
                            </p>
                            {unread > 0 && !conv.is_incoming_request && (
                              <span className="shrink-0 rounded-full bg-ac-primary-strong px-1.5 py-0.5 text-[10px] font-semibold text-ac-on-primary tabular-nums">
                                {unread}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-ac-muted">
                            {conv.is_outgoing_request
                              ? 'Request sent'
                              : conv.last_message?.content || 'Say hello!'}
                          </p>
                        </div>
                      </button>
                    )
                  })}

                  {activeTab === 'chats' && unstartedFriends.length > 0 && (
                    <>
                      <div className="my-2 border-t border-ac-border" />
                      <p className="px-2 text-[11px] font-medium text-ac-muted">Friends</p>
                      {unstartedFriends.map((friend) => (
                        <button
                          key={friend.id}
                          type="button"
                          onClick={() => void handleSelectUser(friend.id)}
                          className="flex w-full cursor-pointer items-center gap-3 rounded-2xl p-2.5 text-left transition-colors hover:bg-ac-hover"
                        >
                          <Avatar src={friend.avatar_url} name={friend.display_name} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm text-ac-text-strong">{friend.display_name}</p>
                            <p className="truncate text-xs text-ac-muted">@{friend.username}</p>
                          </div>
                        </button>
                      ))}
                    </>
                  )}

                  {normalizedQuery && (
                    <>
                      {isSearchingUsers && matchingNewUsers.length === 0 ? (
                        <div className="flex justify-center py-4">
                          <LoadingSpinner size={18} className="text-ac-primary-strong" />
                        </div>
                      ) : (
                        matchingNewUsers.length > 0 && (
                          <>
                            <div className="my-2 border-t border-ac-border" />
                            <p className="px-2 text-[11px] font-medium text-ac-muted">
                              Other people
                            </p>
                            {matchingNewUsers.map((person) => (
                              <button
                                key={person.id}
                                type="button"
                                onClick={() => void handleSelectUser(person.id)}
                                className="flex w-full cursor-pointer items-center gap-3 rounded-2xl p-2.5 text-left transition-colors hover:bg-ac-hover"
                              >
                                <Avatar
                                  src={person.avatar_url}
                                  name={person.display_name}
                                  size="sm"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-sm text-ac-text-strong">
                                    {person.display_name}
                                  </p>
                                  <p className="truncate text-[11px] text-ac-muted">
                                    @{person.username} • Message request
                                  </p>
                                </div>
                              </button>
                            ))}
                          </>
                        )
                      )}
                    </>
                  )}

                  {activeTab === 'chats' &&
                    visibleList.length === 0 &&
                    unstartedFriends.length === 0 &&
                    !normalizedQuery && (
                      <p className="px-2 py-8 text-center text-xs text-ac-muted">
                        Search for anyone above or add friends to start chatting.
                      </p>
                    )}
                </div>
              </aside>

              {/* Active conversation pane */}
              <section className="flex min-h-0 flex-col overflow-hidden rounded-3xl border border-ac-border bg-ac-surface-elevated">
                {!activeConversation ? (
                  <div className="flex flex-1 items-center justify-center p-6">
                    <EmptyState
                      icon={MessageCircle}
                      title={
                        activeTab === 'requests'
                          ? 'Select a message request'
                          : 'Select a conversation'
                      }
                      message={
                        activeTab === 'requests'
                          ? 'Open a request to read, accept, or delete it.'
                          : 'Pick a chat or search for someone on the left.'
                      }
                    />
                  </div>
                ) : (
                  <>
                    <div className="flex shrink-0 items-center justify-between gap-3 border-b border-ac-border px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedProfile({
                            id: activeConversation.peer.id,
                            username: activeConversation.peer.username,
                            display_name: activeConversation.peer.display_name,
                            avatar_url: activeConversation.peer.avatar_url,
                            bio: activeConversation.peer.bio,
                            created_at: activeConversation.peer.created_at,
                            is_online: activeConversation.peer.is_online,
                          })
                        }
                        className="flex cursor-pointer items-center gap-3 rounded-xl text-left transition-opacity hover:opacity-80"
                      >
                        <Avatar
                          src={activeConversation.peer.avatar_url}
                          name={activeConversation.peer.display_name}
                          size="sm"
                        />
                        <div>
                          <p className="font-medium text-ac-text-strong">
                            {activeConversation.peer.display_name}
                          </p>
                          <p className="text-xs text-ac-muted">
                            {activeConversation.peer.is_online ? 'Online' : 'Offline'}
                          </p>
                        </div>
                      </button>

                      {activeConversation.is_incoming_request && (
                        <span className="rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-medium text-ac-danger dark:bg-rose-950/40">
                          Message request
                        </span>
                      )}
                    </div>

                    {activeConversation.is_outgoing_request && (
                      <div className="shrink-0 border-b border-ac-border bg-ac-secondary/60 px-5 py-2.5 text-center text-xs text-ac-text">
                        Message request sent — {activeConversation.peer.display_name} will see it in
                        their Requests until they accept or reply.
                      </div>
                    )}

                    <div className="custom-scrollbar flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-4">
                      {isLoadingMessages ? (
                        <div className="m-auto">
                          <LoadingSpinner size={28} className="text-ac-primary-strong" />
                        </div>
                      ) : messages.length === 0 ? (
                        <p className="m-auto text-center text-sm text-ac-muted">
                          {activeConversation.is_outgoing_request
                            ? `Send a message to ${activeConversation.peer.display_name}. It will appear in their Requests.`
                            : `No messages yet. Say hi to ${activeConversation.peer.display_name}!`}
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
                                    ? 'border border-ac-border-strong bg-ac-secondary text-ac-text-strong'
                                    : 'border border-ac-border bg-ac-surface text-ac-text'
                                }`}
                              >
                                <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                                  {msg.content}
                                </p>
                              </div>
                              <span className="px-1 text-[10px] text-ac-muted">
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
                      <p role="alert" className="px-4 pb-1 text-xs text-ac-danger">
                        {error}
                      </p>
                    )}

                    {activeConversation.is_incoming_request && (
                      <div className="flex shrink-0 flex-col gap-2.5 border-t border-ac-border bg-ac-surface px-4 py-3 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
                        <p className="text-xs text-ac-muted">
                          <span className="font-medium text-ac-text-strong">
                            {activeConversation.peer.display_name}
                          </span>{' '}
                          isn&apos;t your friend. Accept or reply to move this to your Chats.
                        </p>
                        <div className="flex shrink-0 items-center justify-center gap-2">
                          <button
                            type="button"
                            disabled={isHandlingRequest}
                            onClick={() => void handleAcceptRequest()}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-ac-primary-strong px-3.5 py-2 text-xs font-medium text-ac-on-primary transition-colors hover:bg-ac-primary-strong-hover disabled:opacity-50"
                          >
                            <Check size={14} aria-hidden="true" />
                            Accept
                          </button>
                          <button
                            type="button"
                            disabled={isHandlingRequest}
                            onClick={() => void handleDeleteRequest()}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-rose-300/70 bg-rose-50 px-3.5 py-2 text-xs font-medium text-ac-danger transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 disabled:opacity-50"
                          >
                            <Trash2 size={14} aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </div>
                    )}

                    <form
                      onSubmit={handleSend}
                      className="flex shrink-0 items-center gap-2 border-t border-ac-border p-3"
                    >
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder={
                          activeConversation.is_incoming_request
                            ? 'Reply to accept request...'
                            : 'Type a message...'
                        }
                        maxLength={2000}
                        className="min-w-0 flex-1 rounded-full border border-ac-border bg-ac-input px-4 py-2.5 text-sm text-ac-text placeholder:text-ac-muted outline-none focus:border-ac-primary-strong"
                      />
                      <button
                        type="submit"
                        disabled={!draft.trim() || isSending}
                        aria-label="Send message"
                        className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-full bg-ac-primary-strong text-ac-on-primary transition-colors hover:bg-ac-primary-strong-hover disabled:opacity-50"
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

      {selectedProfile && (
        <UserProfileModal
          key={selectedProfile.id}
          user={selectedProfile}
          onClose={() => setSelectedProfile(null)}
          onFriendshipChange={() => {
            void refreshConversations().catch(() => {})
            void listFriends().then(setFriends).catch(() => {})
          }}
        />
      )}
    </main>
  )
}
