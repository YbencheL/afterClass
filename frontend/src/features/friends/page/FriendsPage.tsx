import { useEffect, useState } from 'react'
import { listFriends, removeFriend, addFriend } from '../api/friends.api'
import type { Friend } from '../types/friend.types'
import { Search } from 'lucide-react'
import '../../landing/landing.css'
import FriendsHeader from '../components/FriendsHeader'
import FriendsList from '../components/FriendsList'
import FindFriends from '../components/FindFriends'
import { useAuth } from '../../auth/hooks/useAuth'
import FriendProfileModal from '../components/FriendProfileModal'
import ConfirmModal from '../../../shared/ui/ConfirmModal'
import { useToast } from '../../../shared/ui/useToast'

export default function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [removingFriendId, setRemovingFriendId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState<'list' | 'find'>('list')
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null)
  const [friendToRemove, setFriendToRemove] = useState<Friend | null>(null)
  const { user } = useAuth()
  const { showToast } = useToast()

  useEffect(() => {
    const controller = new AbortController()

    async function loadFriends() {
      try {
        const data = await listFriends(controller.signal)

        if (!controller.signal.aborted) {
          setFriends(data)
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load friends.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadFriends()

    return () => controller.abort()
  }, [])

  function handleRemoveFriend(friend: Friend) {
    if (removingFriendId !== null) return
    setFriendToRemove(friend)
  }

  async function confirmRemoveFriend() {
    const friend = friendToRemove
    if (!friend || removingFriendId !== null) return

    setRemovingFriendId(friend.id)
    setActionError('')

    try {
      await removeFriend(friend.id)

      setFriends((previous) => previous.filter((item) => item.id !== friend.id))
      setFriendToRemove(null)
      showToast({ message: `${friend.display_name} removed from friends.`, variant: 'info' })
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to remove friend.')
      setFriendToRemove(null)
    } finally {
      setRemovingFriendId(null)
    }
  }

  async function handleAddFriend(userId: string) {
    await addFriend(userId)
    setFriends(await listFriends())
    showToast({ message: 'Friend added!', variant: 'success' })
  }

  const searchTerm = search.trim().toLowerCase()

  const filteredFriends = friends.filter(
    (friend) =>
      friend.display_name.toLowerCase().includes(searchTerm) ||
      friend.username.toLowerCase().includes(searchTerm),
  )

  return (
    <main className="mt-2 w-full px-2 pb-2">
      <div
        className="relative isolate flex h-[98dvh] flex-col
        overflow-hidden rounded-4xl border border-[#e0d9ee]
        bg-[#edeaf8] pt-24 pb-2 px-2"
      >
        <div className="hero-rings" aria-hidden="true" />

        <div
          className="mx-auto flex min-h-0 w-full max-w-[900px]
          flex-1 flex-col overflow-hidden rounded-4xl
          border-4 border-white bg-[#eeebf8] p-3 sm:p-5"
        >
          <FriendsHeader
            activeTab={activeTab}
            onTabChange={setActiveTab}
            friendsCount={friends.length}
          />

          {activeTab === 'list' ? (
            <>
              <div
                className="my-5 flex shrink-0 items-center gap-3
            rounded-full border border-[#E0D9EE] bg-white px-5 py-3"
              >
                <Search size={20} className="text-[#9281C4]" />

                <input
                  type="text"
                  name="friends-search"
                  aria-label="Search friends"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search friends..."
                  className="w-full bg-transparent outline-none"
                />
              </div>
              {actionError && (
                <p role="alert" className="my-3 text-sm text-red-500">
                  {actionError}
                </p>
              )}
              <FriendsList
                friends={friends}
                filteredFriends={filteredFriends}
                isLoading={isLoading}
                error={error}
                removingFriendId={removingFriendId}
                onRemoveFriend={handleRemoveFriend}
                onViewFriend={setSelectedFriend}
              />
            </>
          ) : (
            <FindFriends
              friends={friends}
              currentUserId={user?.id}
              isFriendsReady={!isLoading && !error}
              onAddFriend={handleAddFriend}
            />
          )}
        </div>
      </div>
      {selectedFriend && (
        <FriendProfileModal friend={selectedFriend} onClose={() => setSelectedFriend(null)} />
      )}
      <ConfirmModal
        isOpen={friendToRemove !== null}
        title="Remove friend?"
        message={
          friendToRemove
            ? `Are you sure you want to remove ${friendToRemove.display_name} from your friends?`
            : ''
        }
        confirmLabel="Remove friend"
        isLoading={removingFriendId !== null}
        onConfirm={() => void confirmRemoveFriend()}
        onCancel={() => setFriendToRemove(null)}
      />
    </main>
  )
}
