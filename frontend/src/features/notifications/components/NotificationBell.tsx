import { useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import {
  getUnreadCount,
  listNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from '../api/notifications.api'
import type { Notification } from '../types/notification.types'
import NotificationsDropdown from './NotificationsDropdown'
import { useLocation, useNavigate } from 'react-router'
import { useWebSocket } from '../../../shared/realtime/useWebSocket'

export default function NotificationBell() {
  const { pathname } = useLocation()
  const [unreadCount, setUnreadCount] = useState('0')
  const [openForPath, setOpenForPath] = useState<string | null>(null)
  const isOpen = openForPath === pathname
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [isMarkingRead, setIsMarkingRead] = useState(false)
  const [actionError, setActionError] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const { subscribe, isConnected } = useWebSocket()
  const [refreshVersion, setRefreshVersion] = useState(0)

  useEffect(() => {
    if (!isOpen) return

    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpenForPath(null)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenForPath(null)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  useEffect(() => {
    const controller = new AbortController()

    async function loadUnreadCount() {
      try {
        const count = await getUnreadCount(controller.signal)

        if (!controller.signal.aborted) {
          setUnreadCount(count)
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          console.error('Failed to load unread count:', err)
        }
      }
    }

    loadUnreadCount()

    return () => controller.abort()
  }, [isOpen, refreshVersion, isConnected])

  useEffect(() => {
    if (!isOpen) return

    const controller = new AbortController()

    async function loadNotifications() {
      try {
        const [data, count] = await Promise.all([
          listNotifications(controller.signal),
          getUnreadCount(controller.signal),
        ])

        if (!controller.signal.aborted) {
          setNotifications(data)
          setUnreadCount(count)
          setError('')
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load notifications.')
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadNotifications()

    return () => controller.abort()
  }, [isOpen, refreshVersion, isConnected])

  function handleToggle() {
    if (!isOpen) {
      setIsLoading(true)
      setError('')
      setOpenForPath(pathname)
    } else {
      setOpenForPath(null)
    }
  }

  async function handleMarkAsRead(notification: Notification) {
    if (notification.is_read || isMarkingRead) return

    setIsMarkingRead(true)
    setActionError('')

    try {
      await markNotificationAsRead(notification.id)

      setNotifications((previous) =>
        previous.map((item) => (item.id === notification.id ? { ...item, is_read: true } : item)),
      )

      setUnreadCount(await getUnreadCount())
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update notification.')
    } finally {
      setIsMarkingRead(false)
    }
  }

  async function handleMarkAllAsRead() {
    if (unreadCount === '0' || isMarkingRead) return

    setIsMarkingRead(true)
    setActionError('')

    try {
      await markAllNotificationsAsRead()

      setNotifications((previous) =>
        previous.map((item) => ({
          ...item,
          is_read: true,
        })),
      )

      setUnreadCount(await getUnreadCount())
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to mark all notifications as read.',
      )
    } finally {
      setIsMarkingRead(false)
    }
  }

  async function handleNotificationClick(notification: Notification) {
    if (isMarkingRead) return

    if (!notification.is_read) {
      await handleMarkAsRead(notification)
    }

    setOpenForPath(null)

    navigate(`/events/${notification.event_id}`)
  }

  useEffect(() => {
    const unsubscribe = subscribe((message) => {
      if (message.event === 'notification.new') {
        setRefreshVersion((previous) => previous + 1)
      }
    })

    return unsubscribe
  }, [subscribe])
  return (
    <div ref={containerRef} className="static md:relative">
      <button
        onClick={handleToggle}
        aria-expanded={isOpen}
        type="button"
        aria-label={`Notifications (${unreadCount} unread)`}
        className="relative grid size-11 shrink-0 cursor-pointer
        place-items-center rounded-full bg-ac-secondary
        text-ac-text-strong transition-colors hover:bg-ac-secondary-hover"
      >
        <Bell size={21} />

        {unreadCount !== '0' && (
          <span
            className="absolute -right-1 -top-1 flex h-5
          min-w-5 items-center justify-center rounded-full
          border-2 border-ac-surface-elevated bg-red-600
          px-1 text-[10px] font-medium text-white"
          >
            {unreadCount}
          </span>
        )}
      </button>
      {isOpen && (
        <NotificationsDropdown
          notifications={notifications}
          isLoading={isLoading}
          error={error}
          unreadCount={unreadCount}
          isMarkingRead={isMarkingRead}
          actionError={actionError}
          onNotificationClick={handleNotificationClick}
          onMarkAllAsRead={handleMarkAllAsRead}
        />
      )}
    </div>
  )
}
