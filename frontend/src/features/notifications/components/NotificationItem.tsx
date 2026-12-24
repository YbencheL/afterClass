import type { Notification, NotificationType } from '../types/notification.types'

type NotificationItemProps = {
  notification: Notification
  isMarkingRead: boolean
  onNotificationClick: (notification: Notification) => Promise<void>
}

const notificationMessages: Record<NotificationType, string> = {
  applied: 'Someone requested to join your event.',
  withdrawn: 'Someone withdrew their participation request.',
  accepted: 'Your participation request was accepted.',
  rejected: 'Your participation request was rejected.',
  locked: 'The event has been locked.',
  cancelled: 'The event has been cancelled.',
  edited: 'The event details have been updated.',
  kicked: 'You have been removed from the event.',
  invited: 'You have been invited to join an event.',
  waitlist_promoted: 'A spot opened up on your waitlisted event — apply now!',
}

export default function NotificationItem({
  notification,
  isMarkingRead,
  onNotificationClick,
}: NotificationItemProps) {
  return (
    <button
      type="button"
      onClick={() => onNotificationClick(notification)}
      disabled={isMarkingRead}
      className={`flex w-full shrink-0 cursor-pointer items-start
        gap-3 rounded-2xl p-3 text-left transition-colors
        disabled:cursor-default ${
          notification.is_read
            ? 'bg-ac-surface-elevated hover:bg-ac-hover'
            : 'bg-ac-secondary hover:bg-ac-secondary-hover'
        }`}
    >
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ac-text-strong">{notification.title}</p>

        <p className="mt-1 text-sm text-ac-text">{notificationMessages[notification.type]}</p>

        <p className="mt-2 text-xs text-ac-muted">
          {new Date(notification.created_at).toLocaleString()}
        </p>
      </div>
      {!notification.is_read && (
        <span
          className="mt-2 size-2 shrink-0
          rounded-full bg-ac-primary-strong"
        />
      )}
    </button>
  )
}
