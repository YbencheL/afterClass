import { useState } from 'react'
import type { FormEvent } from 'react'

type MessageInputProps = {
  onSend: (content: string) => boolean
  isConnected: boolean
}

export default function MessageInput({ onSend, isConnected }: MessageInputProps) {
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    const content = message.trim()

    if (!content || content.length > 2000) return

    const sent = onSend(content)

    if (!sent) {
      setError('Unable to send message. Please try again.')
      return
    }

    setError('')
    setMessage('')
  }
  return (
    <form onSubmit={handleSubmit} className="shrink-0 p-4">
      <div className="flex items-center gap-3 rounded-2xl border border-ac-border bg-ac-input p-2 focus-within:border-ac-primary-strong">
        <input
          type="text"
          name="message"
          aria-label="Chat message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Type something..."
          maxLength={2000}
          className="min-w-0 flex-1 bg-transparent px-4 py-2 text-ac-text outline-none placeholder:text-ac-muted"
        />

        <button
          type="submit"
          disabled={!message.trim() || !isConnected}
          className="shrink-0 cursor-pointer rounded-xl border border-ac-border-strong bg-ac-secondary px-8 py-2 text-ac-text-strong transition-colors hover:bg-ac-secondary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          Send
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-ac-danger">
          {error}
        </p>
      )}
    </form>
  )
}
