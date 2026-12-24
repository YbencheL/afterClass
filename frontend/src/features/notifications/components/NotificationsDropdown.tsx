import { Bell } from 'lucide-react'
import type { Notification } from '../types/notification.types'
import NotificationItem from './NotificationItem'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'
import EmptyState from '../../../shared/ui/EmptyState'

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
      flex flex-col rounded-3xl border-2 border-ac-border
      bg-ac-surface p-4 shadow-xl
      md:left-auto md:right-0 md:mt-5 md:w-[380px]
      xl:-right-7"
    >
      <div className="mb-4 flex shrink-0 items-center justify-between gap-2">
        <h2 className="text-xl text-ac-text-strong">Notifications</h2>

        <button
          type="button"
          onClick={onMarkAllAsRead}
          disabled={unreadCount === '0' || isMarkingRead || isLoading}
          className="cursor-pointer text-xs text-ac-primary-strong
      hover:underline disabled:cursor-not-allowed
      disabled:opacity-50"
        >
          Mark all as read
        </button>
      </div>

      {actionError && (
        <p role="alert" className="mb-3 text-sm text-ac-danger">
          {actionError}
        </p>
      )}

      {isLoading ? (
        <div className="flex justify-center py-10">
          <LoadingSpinner size={30} className="text-ac-primary-strong" />
        </div>
      ) : error ? (
        <p className="py-5 text-center text-sm text-ac-danger">{error}</p>
      ) : notifications.length === 0 ? (
        <EmptyState icon={Bell} message="You have no notifications yet." />
      ) : (
        <div
          className="custom-scrollbar flex max-h-[50dvh] flex-col
          gap-2 overflow-y-auto pr-1"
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
