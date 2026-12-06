export interface RegisterRequest {
  username: string
  email: string
  password: string
  display_name: string
}

export interface RegisteredUser {
  id: string
  username: string
  email: string
  display_name: string
  created_at: string
}

export interface RegisterResponse {
  status: string
  message: string
  data: {
    user: RegisteredUser
  }
}

export interface LoginRequest {
  email: string
  password: string
}

export type UserRole = 'user' | 'admin'

export interface LoginResponse extends RegisteredUser {
  avatar_url: string | null
  bio: string | null
  oauth_provider: string | null
  two_fa_enabled: boolean
  role: UserRole
}

export type TwoFactorPendingResponse = {
  two_fa_enabled: true
  pendingToken: string
}

export type LoginResult = LoginResponse | TwoFactorPendingResponse
