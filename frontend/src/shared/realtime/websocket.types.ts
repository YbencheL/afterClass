export type WebSocketMessage = {
  event: string
  data: unknown
}

export type WebSocketContextValue = {
  isConnected: boolean
  subscribe: (listener: (message: WebSocketMessage) => void) => () => void
  send: (message: WebSocketMessage) => boolean
}
