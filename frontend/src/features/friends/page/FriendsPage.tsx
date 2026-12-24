import { useCallback, useEffect, useState } from 'react'
import {
  acceptFriendRequest,
  addFriend,
  declineFriendRequest,
  listFriendRequests,
  listFriends,
  removeFriend,
} from '../api/friends.api'
import type { Friend, FriendRequestsData } from '../types/friend.types'
import { Search } from 'lucide-react'
import '../../landing/landing.css'
import FriendsHeader, { type FriendsTab } from '../components/FriendsHeader'
import FriendsList from '../components/FriendsList'
import FriendRequestsList from '../components/FriendRequestsList'
import FindFriends from '../components/FindFriends'
import { useAuth } from '../../auth/hooks/useAuth'
import FriendProfileModal from '../components/FriendProfileModal'
import UserProfileModal, {
  type ProfilePreviewUser,
} from '../../profiles/components/UserProfileModal'
import ConfirmModal from '../../../shared/ui/ConfirmModal'
import { useToast } from '../../../shared/ui/useToast'
import { useWebSocket } from '../../../shared/realtime/useWebSocket'

export default function FriendsPage() {
  const [friends, setFriends] = useState<Friend[]>([])
  const [requests, setRequests] = useState<FriendRequestsData>({ incoming: [], outgoing: [] })
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [removingFriendId, setRemovingFriendId] = useState<string | null>(null)
  const [processingRequestUserId, setProcessingRequestUserId] = useState<string | null>(null)
  const [actionError, setActionError] = useState('')
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState<FriendsTab>('list')
  const [selectedFriend, setSelectedFriend] = useState<Friend | null>(null)
  const [selectedProfile, setSelectedProfile] = useState<ProfilePreviewUser | null>(null)
  const [friendToRemove, setFriendToRemove] = useState<Friend | null>(null)
  const { user } = useAuth()
  const { showToast } = useToast()
  const { subscribe } = useWebSocket()

  const refreshAll = useCallback(async (signal?: AbortSignal) => {
    const [friendList, requestData] = await Promise.all([
      listFriends(signal),
      listFriendRequests(signal),
    ])
    if (!signal?.aborted) {
      setFriends(friendList)
      setRequests(requestData)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        await refreshAll(controller.signal)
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

    void load()
    return () => controller.abort()
  }, [refreshAll])

  useEffect(() => {
    return subscribe((payload) => {
      if (payload.event !== 'friend.request' && payload.event !== 'friend.updated') return
      void refreshAll().catch(() => {})
    })
  }, [subscribe, refreshAll])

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
    const res = await addFriend(userId)
    await refreshAll()
    if (res.friendship_status === 'friends') {
      showToast({ message: 'Friend request accepted — you are now friends!', variant: 'success' })
    } else {
      showToast({ message: 'Friend request sent!', variant: 'success' })
    }
  }

  async function handleAcceptRequest(userId: string, displayName: string) {
    setProcessingRequestUserId(userId)
    setActionError('')
    try {
      await acceptFriendRequest(userId)
      await refreshAll()
      showToast({ message: `You and ${displayName} are now friends!`, variant: 'success' })
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to accept friend request.')
    } finally {
      setProcessingRequestUserId(null)
    }
  }

  async function handleDeclineRequest(userId: string, displayName: string, isOutgoing: boolean) {
    setProcessingRequestUserId(userId)
    setActionError('')
    try {
      await declineFriendRequest(userId)
      await refreshAll()
      showToast({
        message: isOutgoing
          ? `Cancelled request to ${displayName}.`
          : `Declined ${displayName}'s request.`,
        variant: 'info',
      })
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : isOutgoing
            ? 'Failed to cancel friend request.'
            : 'Failed to decline friend request.',
      )
    } finally {
      setProcessingRequestUserId(null)
    }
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
        overflow-hidden rounded-4xl border border-ac-border
        bg-ac-background pt-24 pb-2 px-2"
      >
        <div className="hero-rings" aria-hidden="true" />

        <div
          className="mx-auto flex min-h-0 w-full max-w-[900px]
          flex-1 flex-col overflow-hidden rounded-4xl
          border-4 border-ac-surface-elevated bg-ac-background p-3 sm:p-5"
        >
          <FriendsHeader
            activeTab={activeTab}
            onTabChange={setActiveTab}
            friendsCount={friends.length}
            incomingRequestsCount={requests.incoming.length}
          />

          {activeTab === 'list' ? (
            <>
              <div
                className="my-5 flex shrink-0 items-center gap-3
            rounded-full border border-ac-border bg-ac-input px-5 py-3"
              >
                <Search size={20} className="text-ac-primary-strong" />

                <input
                  type="text"
                  name="friends-search"
                  aria-label="Search friends"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search friends..."
                  className="w-full bg-transparent text-ac-text placeholder:text-ac-muted outline-none"
                />
              </div>
              {actionError && (
                <p role="alert" className="my-3 text-sm text-ac-danger">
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
          ) : activeTab === 'requests' ? (
            <>
              {actionError && (
                <p role="alert" className="mt-3 text-sm text-ac-danger">
                  {actionError}
                </p>
              )}
              <FriendRequestsList
                incoming={requests.incoming}
                outgoing={requests.outgoing}
                isLoading={isLoading}
                error={error}
                processingUserId={processingRequestUserId}
                onAccept={handleAcceptRequest}
                onDecline={handleDeclineRequest}
                onViewProfile={setSelectedProfile}
              />
            </>
          ) : (
            <FindFriends
              friends={friends}
              incomingRequests={requests.incoming}
              outgoingRequests={requests.outgoing}
              currentUserId={user?.id}
              isFriendsReady={!isLoading && !error}
              onAddFriend={handleAddFriend}
              onAcceptRequest={handleAcceptRequest}
              onDeclineRequest={handleDeclineRequest}
              onFriendshipChange={() => void refreshAll().catch(() => {})}
            />
          )}
        </div>
      </div>
      {selectedFriend && (
        <FriendProfileModal friend={selectedFriend} onClose={() => setSelectedFriend(null)} />
      )}
      {selectedProfile && (
        <UserProfileModal
          key={selectedProfile.id}
          user={selectedProfile}
          onClose={() => setSelectedProfile(null)}
          onFriendshipChange={() => void refreshAll().catch(() => {})}
        />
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
