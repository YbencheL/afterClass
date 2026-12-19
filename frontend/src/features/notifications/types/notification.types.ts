export type NotificationType =
  | 'applied'
  | 'withdrawn'
  | 'accepted'
  | 'rejected'
  | 'locked'
  | 'cancelled'
  | 'edited'
  | 'kicked'
  | 'invited'
  | 'waitlist_promoted'

export type Notification = {
  id: string
  event_id: string
  type: NotificationType
  title: string
  is_read: boolean
  created_at: string
}

export type NotificationsResponse = {
  status: 'success'
  data: {
    notifs: Notification[]
  }
}

export type UnreadCountResponse = {
  status: 'success'
  count: string
}

export type NotificationActionResponse = {
  status: 'success'
  message: string
}
