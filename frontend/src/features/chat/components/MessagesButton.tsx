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
  const [refreshVersion, setRefreshVersion] = useState(0)

  const isActive = pathname.startsWith('/messages')

  useEffect(() => {
    const controller = new AbortController()

    async function loadCount() {
      try {
        const count = await getDmUnreadCount(controller.signal)
        if (!controller.signal.aborted) {
          setUnreadCount(count)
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
      if (payload.event !== 'dm.message') return
      const data = payload.data as { message?: DirectMessageItem } | null
      if (!data?.message || data.message.sender_id === user?.id) return
      setRefreshVersion((prev) => prev + 1)
    })
  }, [subscribe, user?.id])

  useEffect(() => {
    const handleDmRead = () => setRefreshVersion((prev) => prev + 1)
    window.addEventListener('afterclass:dm-read', handleDmRead)
    return () => window.removeEventListener('afterclass:dm-read', handleDmRead)
  }, [])

  return (
    <Link
      to="/messages"
      aria-label={`Messages (${unreadCount} unread)`}
      title="Private messages"
      className={`relative grid size-11 shrink-0 cursor-pointer place-items-center rounded-full transition-colors ${
        isActive
          ? 'bg-[#cfc2f0] text-[#351f6b] ring-2 ring-[#b7a5e4]/60'
          : 'bg-[#e3dcf7] text-[#29282b] hover:bg-[#dcd3f1]'
      }`}
    >
      <MessageCircle size={20} aria-hidden="true" />

      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-[#D66D7C] px-1 text-[10px] font-medium text-white tabular-nums">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Link>
  )
}
