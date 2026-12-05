import { createContext } from 'react'
import type { WebSocketContextValue } from './websocket.types'

export const WebSocketContext = createContext<WebSocketContextValue | undefined>(undefined)
