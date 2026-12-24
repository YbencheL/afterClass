import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Check, Clock, Eye, MessageCircle, Search, UserPlus, X } from 'lucide-react'
import { searchUsers } from '../api/friends.api'
import type {
  Friend,
  FriendRequestItem,
  FriendshipStatus,
  PublicUser,
} from '../types/friend.types'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import Avatar from '../../../shared/ui/Avatar'
import Alert from '../../../shared/ui/Alert'
import UserProfileModal, {
  type ProfilePreviewUser,
} from '../../profiles/components/UserProfileModal'

type FindFriendsProps = {
  friends: Friend[]
  incomingRequests: FriendRequestItem[]
  outgoingRequests: FriendRequestItem[]
  currentUserId: string | undefined
  isFriendsReady: boolean
  onAddFriend: (userId: string) => Promise<void>
  onAcceptRequest: (userId: string, displayName: string) => Promise<void>
  onDeclineRequest: (userId: string, displayName: string, isOutgoing: boolean) => Promise<void>
  onFriendshipChange: () => void
}

export default function FindFriends({
  friends,
  incomingRequests,
  outgoingRequests,
  currentUserId,
  isFriendsReady,
  onAddFriend,
  onAcceptRequest,
  onDeclineRequest,
  onFriendshipChange,
}: FindFriendsProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PublicUser[]>([])
  const [searchedQuery, setSearchedQuery] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState('')
  const [busyUserId, setBusyUserId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [selectedProfile, setSelectedProfile] = useState<ProfilePreviewUser | null>(null)

  const trimmedQuery = query.trim()

  useEffect(() => {
    if (!trimmedQuery) return

    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setIsSearching(true)
      setError('')

      try {
        const users = await searchUsers(trimmedQuery, controller.signal)
        if (!controller.signal.aborted) {
          setResults(users)
          setSearchedQuery(trimmedQuery)
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to search users.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false)
        }
      }
    }, 200)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [trimmedQuery])

  function resolveStatus(person: PublicUser): FriendshipStatus {
    if (person.id === currentUserId) return 'self'
    if (friends.some((f) => f.id === person.id)) return 'friends'
    if (incomingRequests.some((r) => r.id === person.id)) return 'pending_received'
    if (outgoingRequests.some((r) => r.id === person.id)) return 'pending_sent'
    return person.friendship_status ?? 'none'
  }

  async function handleAction(action: () => Promise<void>, userId: string, fallbackErr: string) {
    if (!currentUserId || busyUserId !== null || !isFriendsReady) return
    setBusyUserId(userId)
    setActionError('')
    try {
      await action()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : fallbackErr)
    } finally {
      setBusyUserId(null)
    }
  }

  const visibleResults = trimmedQuery ? results : []
  const showEmptyResults =
    trimmedQuery.length > 0 &&
    !isSearching &&
    !error &&
    searchedQuery === trimmedQuery &&
    visibleResults.length === 0

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="my-5 flex shrink-0 items-center gap-3 rounded-full border border-ac-border bg-ac-input px-5 py-3 shadow-xs transition-colors focus-within:border-ac-primary-strong">
        <Search size={20} className="shrink-0 text-ac-primary-strong" aria-hidden="true" />

        <input
          type="text"
          name="friend-search"
          aria-label="Search people by name or username"
          value={query}
          onChange={(e) => {
            const nextValue = e.target.value
            setQuery(nextValue)
            if (!nextValue.trim()) {
              setResults([])
              setSearchedQuery('')
              setError('')
              setIsSearching(false)
            }
          }}
          placeholder="Search by name or username..."
          className="w-full min-w-0 bg-transparent text-sm text-ac-text placeholder:text-ac-muted outline-none sm:text-base"
        />

        {isSearching ? (
          <LoadingSpinner size={18} className="shrink-0 text-ac-primary-strong" />
        ) : (
          query.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setResults([])
                setSearchedQuery('')
                setError('')
              }}
              aria-label="Clear search"
              className="cursor-pointer rounded-full p-1 text-ac-muted transition-colors hover:bg-ac-hover hover:text-ac-text-strong"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )
        )}
      </div>

      {actionError && (
        <Alert variant="error" className="mb-3">
          {actionError}
        </Alert>
      )}

      {!trimmedQuery ? (
        <p className="py-12 text-center text-sm text-ac-muted">
          Start typing a name or username to find people and send friend requests.
        </p>
      ) : error ? (
        <p role="alert" className="py-10 text-center text-sm text-ac-danger">
          {error}
        </p>
      ) : isSearching && visibleResults.length === 0 ? (
        <div className="flex justify-center py-14">
          <LoadingSpinner size={30} className="text-ac-primary-strong" />
        </div>
      ) : showEmptyResults ? (
        <p className="py-12 text-center text-sm text-ac-muted">
          No users found matching &ldquo;{trimmedQuery}&rdquo;.
        </p>
      ) : (
        <div className="custom-scrollbar flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-1 pb-3">
          {visibleResults.map((person) => {
            const status = resolveStatus(person)
            const isSelf = status === 'self'
            const isBusyThis = busyUserId === person.id

            return (
              <div
                key={person.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ac-border bg-ac-surface-elevated px-3.5 py-3 shadow-xs transition-all hover:border-ac-border-strong hover:bg-ac-hover"
              >
                <button
                  type="button"
                  onClick={() =>
                    setSelectedProfile({
                      id: person.id,
                      username: person.username,
                      display_name: person.display_name,
                      avatar_url: person.avatar_url,
                      bio: person.bio,
                      created_at: person.created_at,
                      is_online: person.is_online,
                      friendship_status: status,
                      ...(status === 'friends' ? { roleLabel: 'Friend' } : {}),
                    })
                  }
                  aria-label={`View ${isSelf ? 'your' : `${person.display_name}'s`} profile`}
                  className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ac-primary-strong"
                >
                  <div className="relative w-fit shrink-0 rounded-full ring-2 ring-transparent transition-all group-hover:ring-ac-primary">
                    <Avatar src={person.avatar_url} name={person.display_name} size="responsive" />

                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 grid place-items-center rounded-full bg-ac-overlay text-white opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <Eye size={18} />
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-ac-text-strong transition-colors group-hover:text-ac-primary-strong sm:text-base">
                        {person.display_name}
                      </p>
                      <span className="hidden shrink-0 rounded-full bg-ac-secondary px-2 py-0.5 text-[11px] font-medium text-ac-primary-strong opacity-0 transition-opacity group-hover:opacity-100 sm:inline-block">
                        View profile
                      </span>
                    </div>
                    <p className="truncate text-xs text-ac-muted sm:text-sm">@{person.username}</p>
                  </div>
                </button>

                {isSelf ? (
                  <span className="shrink-0 rounded-full bg-ac-secondary px-3 py-1.5 text-xs font-medium text-ac-primary-strong">
                    You
                  </span>
                ) : (
                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      to={`/messages/${person.id}`}
                      aria-label={`Message ${person.display_name}`}
                      title={
                        status === 'friends' ? 'Message' : 'Send message (goes to their requests)'
                      }
                      className="grid size-9 cursor-pointer place-items-center rounded-xl border border-ac-border-strong bg-ac-secondary text-ac-text-strong transition-colors hover:bg-ac-secondary-hover sm:size-10"
                    >
                      <MessageCircle size={15} aria-hidden="true" />
                    </Link>

                    {status === 'friends' ? (
                      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-300/70 bg-emerald-50 px-3 py-2 text-xs font-medium text-ac-success dark:border-emerald-900/60 dark:bg-emerald-950/40 sm:px-4 sm:text-sm">
                        <Check size={15} aria-hidden="true" />
                        Friends
                      </span>
                    ) : status === 'pending_sent' ? (
                      <button
                        type="button"
                        onClick={() =>
                          void handleAction(
                            () => onDeclineRequest(person.id, person.display_name, true),
                            person.id,
                            'Failed to cancel friend request.',
                          )
                        }
                        disabled={busyUserId !== null}
                        title="Click to cancel request"
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-ac-border-strong bg-ac-surface px-3 py-2 text-xs font-medium text-ac-text transition-colors hover:bg-ac-secondary-hover disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-sm"
                      >
                        <Clock size={14} aria-hidden="true" />
                        <span>{isBusyThis ? 'Cancelling...' : 'Requested'}</span>
                      </button>
                    ) : status === 'pending_received' ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            void handleAction(
                              () => onAcceptRequest(person.id, person.display_name),
                              person.id,
                              'Failed to accept friend request.',
                            )
                          }
                          disabled={busyUserId !== null}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-ac-primary-strong px-3 py-2 text-xs font-medium text-ac-on-primary transition-colors hover:bg-ac-primary-strong-hover disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-sm"
                        >
                          <Check size={15} aria-hidden="true" />
                          <span>{isBusyThis ? 'Saving...' : 'Accept'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleAction(
                              () => onDeclineRequest(person.id, person.display_name, false),
                              person.id,
                              'Failed to decline friend request.',
                            )
                          }
                          disabled={busyUserId !== null}
                          aria-label={`Decline ${person.display_name}'s request`}
                          className="grid size-9 cursor-pointer place-items-center rounded-xl border border-rose-300/70 bg-rose-50 text-ac-danger transition-colors hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:hover:bg-rose-950/70 disabled:cursor-not-allowed disabled:opacity-50 sm:size-10"
                        >
                          <X size={15} aria-hidden="true" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          void handleAction(
                            () => onAddFriend(person.id),
                            person.id,
                            'Failed to send friend request.',
                          )
                        }
                        disabled={busyUserId !== null || !currentUserId || !isFriendsReady}
                        className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-ac-border-strong bg-ac-secondary px-3 py-2 text-xs font-medium text-ac-text-strong transition-colors hover:bg-ac-secondary-hover disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:py-2.5 sm:text-sm"
                      >
                        <UserPlus size={15} aria-hidden="true" />
                        <span>{isBusyThis ? 'Sending...' : 'Add friend'}</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {selectedProfile && (
        <UserProfileModal
          key={selectedProfile.id}
          user={selectedProfile}
          onClose={() => setSelectedProfile(null)}
          onFriendshipChange={onFriendshipChange}
        />
      )}
    </div>
  )
}
