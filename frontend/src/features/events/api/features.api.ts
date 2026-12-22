import { apiFetch } from '../../../shared/api/apiFetch'
import { ApiError } from '../../../shared/api/ApiError'
import type { Event } from '../types/event.types'

async function fetchJson<T>(path: string, errorMessage: string, options?: RequestInit): Promise<T> {
  const response = await apiFetch(path, options)
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    throw new ApiError(
      typeof error?.message === 'string' ? error.message : errorMessage,
      response.status,
      typeof error?.code === 'string' ? error.code : null,
    )
  }
  return (await response.json()) as T
}

// Waitlist
export type WaitlistEntry = {
  id: string
  position: number
  created_at: string
  user: {
    id: string
    username: string
    display_name: string
    avatar_url: string | null
    bio: string | null
    created_at: string
  }
}

export async function joinEventWaitlist(eventId: string) {
  const { data } = await fetchJson<{
    status: 'success'
    data: { waitlist_count: number; my_waitlist_position: number | null }
  }>(`/events/${encodeURIComponent(eventId)}/waitlist`, 'Failed to join waitlist.', {
    method: 'POST',
  })
  return data
}

export async function leaveEventWaitlist(eventId: string) {
  const { data } = await fetchJson<{
    status: 'success'
    data: { waitlist_count: number; my_waitlist_position: number | null }
  }>(`/events/${encodeURIComponent(eventId)}/waitlist/me`, 'Failed to leave waitlist.', {
    method: 'DELETE',
  })
  return data
}

export async function listEventWaitlist(eventId: string, signal?: AbortSignal) {
  const { data } = await fetchJson<{ status: 'success'; data: { waitlist: WaitlistEntry[] } }>(
    `/events/${encodeURIComponent(eventId)}/waitlist`,
    'Failed to load waitlist.',
    { signal },
  )
  return data.waitlist
}

// Saved events
export async function toggleSavedEvent(eventId: string) {
  const { data } = await fetchJson<{ status: 'success'; data: { is_saved: boolean } }>(
    `/events/${encodeURIComponent(eventId)}/save`,
    'Failed to update bookmark.',
    { method: 'POST' },
  )
  return data.is_saved
}

export async function listSavedEvents(signal?: AbortSignal) {
  const { data } = await fetchJson<{
    status: 'success'
    data: { events: (Event & { saved_at: string; is_saved: true })[] }
  }>('/events/me/saved', 'Failed to load saved events.', { signal })
  return data.events
}

// Share QR
export async function getEventShareQr(eventId: string, signal?: AbortSignal) {
  const { data } = await fetchJson<{
    status: 'success'
    data: { url: string; qr_code: string }
  }>(`/events/${encodeURIComponent(eventId)}/share-qr`, 'Failed to generate share QR code.', {
    signal,
  })
  return data
}

// Direct Messages
export type DirectConversationSummary = {
  id: string
  updated_at: string
  peer: {
    id: string
    username: string
    display_name: string
    avatar_url: string | null
    bio: string | null
    created_at: string
    is_online: boolean
  }
  last_message: {
    id: number
    sender_id: string
    content: string
    created_at: string
  } | null
  unread_count?: number
  is_request?: boolean
  request_initiator_id?: string | null
  is_incoming_request?: boolean
  is_outgoing_request?: boolean
  is_friend?: boolean
}

export type DirectMessageItem = {
  id: number
  conversation_id: string
  sender_id: string
  content: string
  created_at: string
  sender: {
    id: string
    username: string
    display_name: string
    avatar_url: string | null
  }
}

export async function listDmConversations(signal?: AbortSignal) {
  const { data } = await fetchJson<{
    status: 'success'
    data: { conversations: DirectConversationSummary[] }
  }>('/dm', 'Failed to load conversations.', { signal })
  return data.conversations
}

export async function openDmConversation(targetUserId: string) {
  const { data } = await fetchJson<{
    status: 'success'
    data: { conversation: Omit<DirectConversationSummary, 'last_message'> }
  }>(`/dm/${encodeURIComponent(targetUserId)}`, 'Failed to open conversation.', { method: 'POST' })
  return data.conversation
}

export async function listDmMessages(conversationId: string, signal?: AbortSignal) {
  const { data } = await fetchJson<{
    status: 'success'
    data: { messages: DirectMessageItem[] }
  }>(`/dm/${encodeURIComponent(conversationId)}/messages`, 'Failed to load messages.', { signal })
  return data.messages
}

export async function sendDmMessage(conversationId: string, content: string) {
  const { data } = await fetchJson<{
    status: 'success'
    data: {
      message: DirectMessageItem
      conversation?: {
        conversation_id: string
        is_request: boolean
        request_initiator_id: string | null
      }
    }
  }>(`/dm/${encodeURIComponent(conversationId)}/messages`, 'Failed to send message.', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  })
  return data.message
}

export async function acceptDmRequest(conversationId: string) {
  const { data } = await fetchJson<{
    status: 'success'
    data: { conversation_id: string }
  }>(`/dm/${encodeURIComponent(conversationId)}/accept`, 'Failed to accept message request.', {
    method: 'POST',
  })
  return data.conversation_id
}

export async function deleteDmRequest(conversationId: string) {
  const { data } = await fetchJson<{
    status: 'success'
    data: { conversation_id: string }
  }>(`/dm/${encodeURIComponent(conversationId)}`, 'Failed to delete message request.', {
    method: 'DELETE',
  })
  return data.conversation_id
}

export async function getDmUnreadCount(signal?: AbortSignal) {
  const { data } = await fetchJson<{
    status: 'success'
    data: { unread_count: number; request_count?: number }
  }>('/dm/unread-count', 'Failed to load unread messages count.', { signal })
  return {
    unread_count: data.unread_count ?? 0,
    request_count: data.request_count ?? 0,
  }
}

export async function markDmRead(conversationId: string) {
  const { data } = await fetchJson<{
    status: 'success'
    data: { unread_count: number; request_count?: number }
  }>(`/dm/${encodeURIComponent(conversationId)}/read`, 'Failed to mark messages as read.', {
    method: 'POST',
  })
  return {
    unread_count: data.unread_count ?? 0,
    request_count: data.request_count ?? 0,
  }
}

// Group Chat Polls
export type ChatPollOption = {
  id: string
  label: string
  position: number
  votes_count: number
}

export type ChatPoll = {
  id: string
  room_id: string
  question: string
  created_at: string
  creator: {
    id: string
    username: string
    display_name: string
    avatar_url: string | null
  }
  total_votes: number
  my_option_id: string | null
  options: ChatPollOption[]
}

export async function listRoomPolls(roomId: string, signal?: AbortSignal) {
  const { data } = await fetchJson<{ status: 'success'; data: { polls: ChatPoll[] } }>(
    `/rooms/${encodeURIComponent(roomId)}/polls`,
    'Failed to load polls.',
    { signal },
  )
  return data.polls
}

export async function createRoomPoll(roomId: string, question: string, options: string[]) {
  const { data } = await fetchJson<{ status: 'success'; data: { poll: ChatPoll } }>(
    `/rooms/${encodeURIComponent(roomId)}/polls`,
    'Failed to create poll.',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, options }),
    },
  )
  return data.poll
}

export async function voteOnPoll(pollId: string, optionId: string) {
  const { data } = await fetchJson<{ status: 'success'; data: { poll: ChatPoll } }>(
    `/polls/${encodeURIComponent(pollId)}/vote`,
    'Failed to submit vote.',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ option_id: optionId }),
    },
  )
  return data.poll
}

// Moderation Reports
export type ReportTargetType = 'event' | 'user' | 'message' | 'memory_comment'
export type ReportStatus = 'open' | 'resolved' | 'dismissed'

export type ModerationReport = {
  id: string
  reporter_id: string
  target_type: ReportTargetType
  target_id: string
  reason: string
  details: string | null
  status: ReportStatus
  created_at: string
  resolved_at: string | null
  reporter: { id: string; username: string; display_name: string; avatar_url: string | null }
  reviewed_by: { id: string; username: string; display_name: string } | null
}

export async function submitReport(payload: {
  target_type: ReportTargetType
  target_id: string
  reason: string
  details?: string
}) {
  const { data } = await fetchJson<{ status: 'success'; data: { report: ModerationReport } }>(
    '/reports',
    'Failed to submit report.',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  )
  return data.report
}

export async function listAdminReports(status: 'all' | ReportStatus = 'all', signal?: AbortSignal) {
  const { data } = await fetchJson<{ status: 'success'; data: { reports: ModerationReport[] } }>(
    `/admin/reports?status=${encodeURIComponent(status)}`,
    'Failed to load reports.',
    { signal },
  )
  return data.reports
}

export async function updateAdminReportStatus(reportId: string, status: ReportStatus) {
  const { data } = await fetchJson<{ status: 'success'; data: { report: ModerationReport } }>(
    `/admin/reports/${encodeURIComponent(reportId)}`,
    'Failed to update report.',
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    },
  )
  return data.report
}
