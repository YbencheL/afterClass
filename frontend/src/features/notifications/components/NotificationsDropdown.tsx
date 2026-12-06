import { Bell } from 'lucide-react'
import type { Notification } from '../types/notification.types'
import NotificationItem from './NotificationItem'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'

type NotificationsDropdownProps = {
  notifications: Notification[]
  isLoading: boolean
  error: string
  unreadCount: string
  isMarkingRead: boolean
  actionError: string
  onNotificationClick: (notification: Notification) => Promise<void>
  onMarkAllAsRead: () => Promise<void>
}

export default function NotificationsDropdown({
  notifications,
  isLoading,
  error,
  unreadCount,
  isMarkingRead,
  actionError,
  onNotificationClick,
  onMarkAllAsRead,
}: NotificationsDropdownProps) {
  return (
    <div
      className="absolute inset-x-3 top-full z-50 mt-2
      flex flex-col rounded-3xl border-2 border-[#E5E1ED]
      bg-[#F6F4FB] p-4 shadow-xl
      md:left-auto md:right-0 md:mt-5 md:w-[380px]
      xl:-right-7"
    >
      <div className="mb-4 flex shrink-0 items-center justify-between gap-2">
        <h2 className="text-xl text-[#333333]">Notifications</h2>

        <button
          type="button"
          onClick={onMarkAllAsRead}
          disabled={unreadCount === '0' || isMarkingRead || isLoading}
          className="cursor-pointer text-xs text-[#9281C4]
      hover:underline disabled:cursor-not-allowed
      disabled:opacity-50"
        >
          Mark all as read
        </button>
      </div>

      {actionError && (
        <p role="alert" className="mb-3 text-sm text-red-500">
          {actionError}
        </p>
      )}

      {isLoading ? (
        <div className="flex justify-center py-10">
          <LoadingSpinner size={30} className=" text-[#9281C4]" />
        </div>
      ) : error ? (
        <p className="py-5 text-center text-sm text-red-500">{error}</p>
      ) : notifications.length === 0 ? (
        <div
          className="flex flex-col items-center gap-3
          py-10 text-[#969696]"
        >
          <Bell size={32} />
          <p>You have no notifications yet.</p>
        </div>
      ) : (
        <div
          className="flex max-h-[50dvh] flex-col
          gap-2 overflow-y-auto"
        >
          {notifications.map((notification) => (
            <NotificationItem
              key={notification.id}
              notification={notification}
              isMarkingRead={isMarkingRead}
              onNotificationClick={onNotificationClick}
            />
          ))}
        </div>
      )}
    </div>
  )
}
