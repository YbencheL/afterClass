import type { LoginResponse, UserRole } from '../../auth/types/auth.types'

export type AdminUser = LoginResponse

export type AdminUsersResponse = {
  status: 'success'
  data: {
    safeUsers: AdminUser[]
  }
}

export type AdminUserResponse = {
  status: 'success'
  data: {
    safeUser: AdminUser
  }
}

export type UpdateAdminUserRequest = {
  username?: string
  display_name?: string
  bio?: string
  role?: UserRole
}

export type UpdateAdminUserResponse = {
  status: 'success'
  data: AdminUser
}
