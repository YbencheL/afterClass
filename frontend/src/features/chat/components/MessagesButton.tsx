import { useEffect, useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { getDmUnreadCount } from '../../events/api/features.api'
import type { DirectMessageItem } from '../../events/api/features.api'
import { useAuth } from '../../auth/hooks/useAuth'
import { useWebSocket } from '../../../shared/realtime/useWebSocket'

export default function MessagesButton() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  const { subscribe, isConnected } = useWebSocket()
  const [unreadCount, setUnreadCount] = useState(0)
  const [requestCount, setRequestCount] = useState(0)
  const [refreshVersion, setRefreshVersion] = useState(0)

  const isActive = pathname.startsWith('/messages')

  useEffect(() => {
    const controller = new AbortController()

    async function loadCount() {
      try {
        const counts = await getDmUnreadCount(controller.signal)
        if (!controller.signal.aborted) {
          setUnreadCount(counts.unread_count)
          setRequestCount(counts.request_count)
        }
      } catch {
        // Keep badge silent if unread lookup fails temporarily.
      }
    }

    void loadCount()
    return () => controller.abort()
  }, [pathname, isConnected, refreshVersion])

  useEffect(() => {
    return subscribe((payload) => {
      if (payload.event === 'dm.message') {
        const data = payload.data as { message?: DirectMessageItem } | null
        if (!data?.message || data.message.sender_id === user?.id) return
        setRefreshVersion((prev) => prev + 1)
      } else if (
        payload.event === 'dm.request_accepted' ||
        payload.event === 'dm.request_deleted' ||
        payload.event === 'friend.updated'
      ) {
        setRefreshVersion((prev) => prev + 1)
      }
    })
  }, [subscribe, user?.id])

  useEffect(() => {
    const handleDmRead = () => setRefreshVersion((prev) => prev + 1)
    window.addEventListener('afterclass:dm-read', handleDmRead)
    return () => window.removeEventListener('afterclass:dm-read', handleDmRead)
  }, [])

  const totalBadge = unreadCount + requestCount
  const label =
    requestCount > 0
      ? `Messages (${unreadCount} unread, ${requestCount} requests)`
      : `Messages (${unreadCount} unread)`

  return (
    <Link
      to="/messages"
      aria-label={label}
      title={requestCount > 0 ? `${requestCount} message request(s)` : 'Private messages'}
      className={`relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-colors ${
        isActive
          ? 'bg-ac-primary-strong text-ac-on-primary ring-2 ring-ac-primary/50'
          : 'bg-ac-secondary text-ac-text-strong hover:bg-ac-secondary-hover'
      }`}
    >
      <MessageCircle size={20} aria-hidden="true" />

      {totalBadge > 0 && (
        <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-ac-surface-elevated bg-red-600 px-1 text-[10px] font-medium text-white tabular-nums">
          {totalBadge > 99 ? '99+' : totalBadge}
        </span>
      )}
    </Link>
  )
}
