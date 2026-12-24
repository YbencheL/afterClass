import { useEffect, useState, type FormEvent } from 'react'
import { BarChart3, Plus, Trash2, X } from 'lucide-react'
import {
  createRoomPoll,
  listRoomPolls,
  voteOnPoll,
  type ChatPoll,
} from '../../events/api/features.api'
import { useWebSocket } from '../../../shared/realtime/useWebSocket'
import LoadingSpinner from '../../../shared/ui/LoadingSpinner'

type RoomPollsPanelProps = {
  roomId: string
  isReadOnly: boolean
  onClose: () => void
}

export default function RoomPollsPanel({ roomId, isReadOnly, onClose }: RoomPollsPanelProps) {
  const { subscribe } = useWebSocket()
  const [polls, setPolls] = useState<ChatPoll[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [question, setQuestion] = useState('')
  const [options, setOptions] = useState(['', ''])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [votingPollId, setVotingPollId] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function load() {
      try {
        const data = await listRoomPolls(roomId, controller.signal)
        if (!controller.signal.aborted) setPolls(data)
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Failed to load polls.')
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }

    void load()
    return () => controller.abort()
  }, [roomId])

  useEffect(() => {
    return subscribe((msg) => {
      if (msg.event !== 'room.poll') return
      const data = msg.data as { room_id?: string; poll?: ChatPoll } | null
      const incoming = data?.poll
      if (!incoming || data?.room_id !== roomId) return

      setPolls((prev) => {
        const exists = prev.find((p) => p.id === incoming.id)
        if (!exists) return [incoming, ...prev]
        // Keep current user's personal vote selection when merging broadcast updates.
        return prev.map((p) =>
          p.id === incoming.id
            ? { ...incoming, my_option_id: p.my_option_id }
            : p,
        )
      })
    })
  }, [subscribe, roomId])

  async function handleCreatePoll(e: FormEvent) {
    e.preventDefault()
    const cleanQuestion = question.trim()
    const cleanOptions = options.map((o) => o.trim()).filter(Boolean)
    if (cleanQuestion.length < 3 || cleanOptions.length < 2 || isSubmitting) return

    setIsSubmitting(true)
    setError('')
    try {
      const created = await createRoomPoll(roomId, cleanQuestion, cleanOptions)
      setPolls((prev) => (prev.some((p) => p.id === created.id) ? prev : [created, ...prev]))
      setQuestion('')
      setOptions(['', ''])
      setShowCreate(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create poll.')
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleVote(pollId: string, optionId: string) {
    if (isReadOnly || votingPollId) return
    setVotingPollId(pollId)
    setError('')
    try {
      const updated = await voteOnPoll(pollId, optionId)
      setPolls((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to vote.')
    } finally {
      setVotingPollId(null)
    }
  }

  return (
    <div className="shrink-0 border-b border-ac-border bg-ac-surface p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium text-ac-text-strong">
          <BarChart3 size={16} className="text-ac-primary-strong" aria-hidden="true" />
          Group polls ({polls.length})
        </div>
        <div className="flex items-center gap-1.5">
          {!isReadOnly && (
            <button
              type="button"
              onClick={() => setShowCreate((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-ac-secondary px-3 py-1 text-xs font-medium text-ac-text-strong transition-colors hover:bg-ac-secondary-hover"
            >
              <Plus size={13} aria-hidden="true" />
              {showCreate ? 'Hide form' : 'New poll'}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close polls panel"
            className="cursor-pointer rounded-full p-1 text-ac-muted hover:bg-ac-hover hover:text-ac-text-strong"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-2 text-xs text-ac-danger">
          {error}
        </p>
      )}

      {showCreate && !isReadOnly && (
        <form onSubmit={handleCreatePoll} className="mb-3 space-y-2 rounded-2xl border border-ac-border bg-ac-surface-elevated p-3">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={200}
            placeholder="Ask the group a question..."
            className="w-full rounded-xl border border-ac-border bg-ac-input px-3 py-2 text-xs text-ac-text placeholder:text-ac-muted outline-none focus:border-ac-primary-strong"
          />
          <div className="space-y-1.5">
            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={opt}
                  maxLength={120}
                  onChange={(e) =>
                    setOptions((prev) => prev.map((item, i) => (i === idx ? e.target.value : item)))
                  }
                  placeholder={`Option ${idx + 1}`}
                  className="min-w-0 flex-1 rounded-xl border border-ac-border bg-ac-input px-3 py-1.5 text-xs text-ac-text placeholder:text-ac-muted outline-none focus:border-ac-primary-strong"
                />
                {options.length > 2 && (
                  <button
                    type="button"
                    aria-label={`Remove option ${idx + 1}`}
                    onClick={() => setOptions((prev) => prev.filter((_, i) => i !== idx))}
                    className="cursor-pointer rounded-lg p-1.5 text-ac-danger hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between pt-1">
            {options.length < 5 ? (
              <button
                type="button"
                onClick={() => setOptions((prev) => [...prev, ''])}
                className="cursor-pointer text-xs font-medium text-ac-primary-strong hover:underline"
              >
                + Add option
              </button>
            ) : (
              <span />
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer rounded-xl bg-ac-primary-strong px-3.5 py-1.5 text-xs font-medium text-ac-on-primary hover:bg-ac-primary-strong-hover disabled:opacity-60"
            >
              {isSubmitting ? 'Creating...' : 'Post poll'}
            </button>
          </div>
        </form>
      )}

      <div className="custom-scrollbar flex max-h-56 flex-col gap-2 overflow-y-auto pr-1">
        {isLoading ? (
          <div className="flex justify-center py-4">
            <LoadingSpinner size={22} className="text-ac-primary-strong" />
          </div>
        ) : polls.length === 0 ? (
          <p className="py-3 text-center text-xs text-ac-muted">
            No polls yet. Start one to decide times, spots, or ideas!
          </p>
        ) : (
          polls.map((poll) => (
            <div key={poll.id} className="rounded-2xl border border-ac-border bg-ac-surface-elevated p-3">
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <p className="text-xs font-semibold text-ac-text-strong">{poll.question}</p>
                <span className="shrink-0 text-[10px] text-ac-muted tabular-nums">
                  {poll.total_votes} {poll.total_votes === 1 ? 'vote' : 'votes'}
                </span>
              </div>
              <div className="space-y-1.5">
                {poll.options.map((option) => {
                  const pct =
                    poll.total_votes > 0
                      ? Math.round((option.votes_count / poll.total_votes) * 100)
                      : 0
                  const isMine = poll.my_option_id === option.id
                  return (
                    <button
                      key={option.id}
                      type="button"
                      disabled={isReadOnly || votingPollId === poll.id}
                      onClick={() => void handleVote(poll.id, option.id)}
                      className={`relative w-full cursor-pointer overflow-hidden rounded-xl border px-3 py-1.5 text-left text-xs transition-colors disabled:cursor-default ${
                        isMine
                          ? 'border-ac-primary-strong text-ac-text-strong'
                          : 'border-ac-border text-ac-text hover:border-ac-border-strong'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        style={{ width: `${pct}%` }}
                        className={`pointer-events-none absolute inset-y-0 left-0 transition-all duration-300 ${
                          isMine ? 'bg-ac-secondary-hover' : 'bg-ac-hover'
                        }`}
                      />
                      <span className="relative flex items-center justify-between gap-2">
                        <span className="truncate font-medium">{option.label}</span>
                        <span className="shrink-0 text-[10px] tabular-nums">
                          {option.votes_count} ({pct}%)
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
