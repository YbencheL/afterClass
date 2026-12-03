import type { EventMember, EventStatus } from '../../events/types/event.types'

export type MessageType = 'user' | 'system'

export type ChatMessage = {
  id: number
  room_id: string
  type: MessageType
  content: string
  created_at: string
  sender: EventMember | null
}

export type ChatRoomEvent = {
  id: string
  title: string
  status: EventStatus
  state: EventStatus | 'past'
  starts_at: string
  ends_at: string
  created_at: string
  cover_image_url: string | null
}

export type LastMessage = {
  id: number
  type: MessageType
  content: string
  sender_id: string | null
  created_at: string
}

export type ChatRoom = {
  id: string
  event_id: string
  event: ChatRoomEvent
  read_only: boolean
  unread_count: number
  last_read_message_id: number | null
  last_message: LastMessage | null
}

export type ChatRoomsResponse = {
  status: 'success'
  data: {
    rooms: ChatRoom[]
  }
}

export type ChatMessagesResponse = {
  status: 'success'
  data: {
    messages: ChatMessage[]
    has_more: boolean
    next_before_id: number | null
  }
}

export type MarkAsReadResponse = {
  status: 'success'
  data: {
    room_id: string
    last_read_message_id: number
    unread_count: number
  }
}

export type UnreadSnapshot = {
  count: number
  lastReadId: number | null
}
