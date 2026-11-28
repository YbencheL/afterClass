export class ApiError extends Error {
  readonly statusCode: number
  readonly code: string | null

  constructor(message: string, statusCode: number, code: string | null = null) {
    super(message)

    this.name = 'ApiError'
    this.statusCode = statusCode
    this.code = code
  }
}
