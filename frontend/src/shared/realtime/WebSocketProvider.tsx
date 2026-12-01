import { useRef, useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { WebSocketContext } from './WebSocketContext'
import type { WebSocketMessage } from './websocket.types'
import { useAuth } from '../../features/auth/hooks/useAuth'

export function WebSocketProvider({ children }: { children: ReactNode }) {
  const { user, status } = useAuth()
  const userId = status === 'authenticated' ? user?.id : undefined
  const [isConnected, setIsConnected] = useState(false)

  const listeners = useRef(new Set<(message: WebSocketMessage) => void>())

  const subscribe = useCallback((listener: (message: WebSocketMessage) => void) => {
    listeners.current.add(listener)

    return () => {
      listeners.current.delete(listener)
    }
  }, [])

  useEffect(() => {
    if (!userId) return

    let socket: WebSocket | undefined
    let reconnectTimer: number | undefined
    let shouldReconnect = true

    function connect() {
      const apiUrl = new URL(import.meta.env.VITE_API_BASE_URL, window.location.origin)

      const wsUrl = new URL('/ws', apiUrl)

      wsUrl.protocol = apiUrl.protocol === 'https:' ? 'wss:' : 'ws:'

      const connection = new WebSocket(wsUrl.toString())
      socket = connection

      connection.onopen = () => {
        setIsConnected(true)
        console.log('WebSocket connected')
      }

      connection.onclose = (event) => {
        setIsConnected(false)
        console.log('WebSocket disconnected')

        if (shouldReconnect && event.code !== 1008) {
          reconnectTimer = window.setTimeout(connect, 3000)
        }
      }

      connection.onmessage = (event) => {
        let message: WebSocketMessage

        try {
          message = JSON.parse(event.data)
        } catch (error) {
          console.error('Invalid WebSocket message:', error)
          return
        }

        listeners.current.forEach((listener) => {
          listener(message)
        })
      }
    }

    connect()

    return () => {
      shouldReconnect = false

      window.clearTimeout(reconnectTimer)

      if (socket) {
        socket.onopen = null
        socket.onclose = null
        socket.onmessage = null
        socket.close()
      }

      setIsConnected(false)
    }
  }, [userId])

  return (
    <WebSocketContext.Provider value={{ isConnected, subscribe }}>
      {children}
    </WebSocketContext.Provider>
  )
}
