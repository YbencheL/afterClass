import { useRef, useCallback, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { WebSocketContext } from './WebSocketContext'
import type { WebSocketMessage } from './websocket.types'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { API_BASE_URL } from '../api/apiConfig'

export function WebSocketProvider({ children }: { children: ReactNode }) {
  const { user, status } = useAuth()
  const userId = status === 'authenticated' ? user?.id : undefined
  const [isConnected, setIsConnected] = useState(false)

  const listeners = useRef(new Set<(message: WebSocketMessage) => void>())
  const socketRef = useRef<WebSocket | null>(null)

  const subscribe = useCallback((listener: (message: WebSocketMessage) => void) => {
    listeners.current.add(listener)

    return () => {
      listeners.current.delete(listener)
    }
  }, [])

  const send = useCallback((message: WebSocketMessage): boolean => {
    const socket = socketRef.current

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return false
    }

    try {
      socket.send(JSON.stringify(message))
      return true
    } catch (error) {
      console.error('Failed to send WebSocket message:', error)
      return false
    }
  }, [])

  useEffect(() => {
    if (!userId) return

    let reconnectTimer: number | undefined
    let shouldReconnect = true

    function connect() {
      const apiUrl = new URL(API_BASE_URL, window.location.origin)

      const wsUrl = new URL('/ws', apiUrl)

      wsUrl.protocol = apiUrl.protocol === 'https:' ? 'wss:' : 'ws:'

      const connection = new WebSocket(wsUrl.toString())
      socketRef.current = connection

      connection.onopen = () => {
        setIsConnected(true)
      }

      connection.onclose = (event) => {
        setIsConnected(false)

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

      const socket = socketRef.current

      if (socket) {
        socket.onopen = null
        socket.onclose = null
        socket.onmessage = null
        socket.close()
      }

      socketRef.current = null

      setIsConnected(false)
    }
  }, [userId])

  return (
    <WebSocketContext.Provider value={{ isConnected, subscribe, send }}>
      {children}
    </WebSocketContext.Provider>
  )
}
