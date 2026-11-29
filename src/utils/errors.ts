import type { AppErrorCode, AppErrorLike } from '../types'

export class AppError extends Error implements AppErrorLike {
  readonly code: AppErrorCode
  constructor(code: AppErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options)
    this.name = 'AppError'
    this.code = code
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError
}

const MESSAGES: Partial<Record<AppErrorCode, string>> = {
  'permission-denied': 'Anda tidak memiliki izin untuk melakukan tindakan ini.',
  offline: 'Tidak ada koneksi internet. Coba lagi setelah online.',
  'not-found': 'Data tidak ditemukan.',
  'auth/requires-recent-login': 'Silakan masuk ulang untuk melanjutkan tindakan ini.',
  'auth/cancelled': 'Proses masuk dibatalkan.',
  'auth/failed': 'Gagal masuk. Silakan coba lagi.',
  unknown: 'Terjadi kesalahan. Silakan coba lagi.',
}

function make(code: AppErrorCode, cause: unknown): AppError {
  return new AppError(code, MESSAGES[code] ?? MESSAGES.unknown!, { cause })
}

/** Batal login dari plugin @capacitor-firebase/authentication (kode mis. SIGN_IN_CANCELED) atau pesan login dibatalkan. */
function isPluginCancel(code: string, message: string): boolean {
  if (/^[A-Z][A-Z_]*CANCEL(L)?ED$/.test(code)) return true
  return /(user|sign[- ]?in|login).*cancel|cancel.*(sign[- ]?in|login)/i.test(message)
}

/**
 * Ubah error apa pun (FirebaseError, error plugin Capacitor, Error biasa) menjadi AppError
 * dengan pesan Bahasa Indonesia. Pemetaan berdasarkan string `code` (duck-typing).
 */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error

  const obj = typeof error === 'object' && error !== null ? (error as Record<string, unknown>) : null
  const code = obj && typeof obj.code === 'string' ? obj.code : ''
  const message =
    obj && typeof obj.message === 'string' ? obj.message : typeof error === 'string' ? error : ''

  switch (code) {
    case 'permission-denied':
    case 'firestore/permission-denied':
      return make('permission-denied', error)
    case 'unavailable':
    case 'auth/network-request-failed':
      return make('offline', error)
    case 'not-found':
      return make('not-found', error)
    case 'auth/requires-recent-login':
      return make('auth/requires-recent-login', error)
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return make('auth/cancelled', error)
  }
  if (code === 'cancelled' || code === 'firestore/cancelled') return make('unknown', error)
  if (isPluginCancel(code, message)) return make('auth/cancelled', error)
  if (code.startsWith('auth/')) return make('auth/failed', error)
  return make('unknown', error)
}
