import { useEffect, useState } from 'react'
import { Check, Eye, Search, UserPlus, X } from 'lucide-react'
import { searchUsers } from '../api/friends.api'
import type { PublicUser, Friend } from '../types/friend.types'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import Avatar from '../../../shared/ui/Avatar'
import Alert from '../../../shared/ui/Alert'
import UserProfileModal, {
  type ProfilePreviewUser,
} from '../../profiles/components/UserProfileModal'

type FindFriendsProps = {
  friends: Friend[]
  currentUserId: string | undefined
  isFriendsReady: boolean
  onAddFriend: (userId: string) => Promise<void>
}

export default function FindFriends({
  friends,
  currentUserId,
  isFriendsReady,
  onAddFriend,
}: FindFriendsProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PublicUser[]>([])
  const [searchedQuery, setSearchedQuery] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState('')
  const [addingUserId, setAddingUserId] = useState<string | null>(null)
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

  async function handleAddFriend(userId: string) {
    if (!currentUserId || addingUserId !== null || !isFriendsReady) return

    setAddingUserId(userId)
    setActionError('')

    try {
      await onAddFriend(userId)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to add friend.')
    } finally {
      setAddingUserId(null)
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
      <div className="my-5 flex shrink-0 items-center gap-3 rounded-full border border-[#E0D9EE] bg-white px-5 py-3 shadow-xs transition-colors focus-within:border-[#9281C4]">
        <Search size={20} className="shrink-0 text-[#9281C4]" aria-hidden="true" />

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
          className="w-full min-w-0 bg-transparent text-sm outline-none sm:text-base"
        />

        {isSearching ? (
          <LoadingSpinner size={18} className="shrink-0 text-[#9281C4]" />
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
              className="cursor-pointer rounded-full p-1 text-[#777777] transition-colors hover:bg-[#eeeaf9] hover:text-[#333333]"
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
        <p className="py-12 text-center text-sm text-[#777777]">
          Start typing a name or username to find people.
        </p>
      ) : error ? (
        <p role="alert" className="py-10 text-center text-sm text-ac-danger">
          {error}
        </p>
      ) : isSearching && visibleResults.length === 0 ? (
        <div className="flex justify-center py-14">
          <LoadingSpinner size={30} className="text-[#9281C4]" />
        </div>
      ) : showEmptyResults ? (
        <p className="py-12 text-center text-sm text-[#777777]">
          No users found matching &ldquo;{trimmedQuery}&rdquo;.
        </p>
      ) : (
        <div className="custom-scrollbar flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-1 pb-3">
          {visibleResults.map((person) => {
            const isSelf = person.id === currentUserId
            const isFriend = friends.some((friend) => friend.id === person.id)
            const isAddingThis = addingUserId === person.id

            return (
              <div
                key={person.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#ece7f7] bg-white px-3.5 py-3 shadow-xs transition-all hover:border-[#d8cef0] hover:bg-[#FAF9FD]"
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
                      ...(isFriend ? { roleLabel: 'Friend' } : {}),
                    })
                  }
                  aria-label={`View ${isSelf ? 'your' : `${person.display_name}'s`} profile`}
                  className="group flex min-w-0 flex-1 cursor-pointer items-center gap-3.5 rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-600"
                >
                  <div className="relative w-fit shrink-0 rounded-full ring-2 ring-transparent transition-all group-hover:ring-[#cfc2f0]">
                    <Avatar src={person.avatar_url} name={person.display_name} size="responsive" />

                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 grid place-items-center rounded-full bg-[#35265b]/45 text-white opacity-0 transition-opacity group-hover:opacity-100"
                    >
                      <Eye size={18} />
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-medium text-[#222222] transition-colors group-hover:text-[#584189] sm:text-base">
                        {person.display_name}
                      </p>
                      <span className="hidden shrink-0 rounded-full bg-[#f0ebfb] px-2 py-0.5 text-[11px] font-medium text-[#6e67c5] opacity-0 transition-opacity group-hover:opacity-100 sm:inline-block">
                        View profile
                      </span>
                    </div>
                    <p className="truncate text-xs text-[#777777] sm:text-sm">@{person.username}</p>
                  </div>
                </button>

                {isSelf ? (
                  <span className="shrink-0 rounded-full bg-[#f0ebfb] px-3 py-1.5 text-xs font-medium text-[#6e67c5]">
                    You
                  </span>
                ) : isFriend ? (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#B3DEB7] bg-[#E5F5E6] px-3 py-2 text-xs font-medium text-[#397548] sm:px-4 sm:text-sm">
                    <Check size={15} aria-hidden="true" />
                    Added
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleAddFriend(person.id)}
                    disabled={addingUserId !== null || !currentUserId || !isFriendsReady}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-[#D8CDED] bg-[#E8E3F5] px-3 py-2 text-xs font-medium text-[#442477] transition-colors hover:bg-[#DCD3F1] disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:py-2.5 sm:text-sm"
                  >
                    <UserPlus size={15} aria-hidden="true" />
                    <span>{isAddingThis ? 'Adding...' : 'Add friend'}</span>
                  </button>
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
        />
      )}
    </div>
  )
}
