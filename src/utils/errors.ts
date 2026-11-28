import type { AppErrorCode, AppErrorLike } from '../types'
import { notImplemented } from './notImplemented'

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

/**
 * Ubah error apa pun (FirebaseError, error plugin Capacitor, Error biasa) menjadi AppError
 * dengan pesan Bahasa Indonesia. Pemetaan minimum berdasarkan string `code`:
 * - 'permission-denied' | 'firestore/permission-denied'       -> 'permission-denied'
 * - 'unavailable' | 'auth/network-request-failed'             -> 'offline'
 * - 'not-found'                                               -> 'not-found'
 * - 'auth/requires-recent-login'                              -> 'auth/requires-recent-login'
 * - 'auth/popup-closed-by-user' | 'auth/cancelled-popup-request'
 *   | pesan plugin mengandung 'cancel' (case-insensitive)      -> 'auth/cancelled'
 * - kode lain berawalan 'auth/'                               -> 'auth/failed'
 * - AppError                                                  -> dikembalikan apa adanya
 * - selain itu                                                -> 'unknown'
 */
export function toAppError(error: unknown): AppError {
  return notImplemented('toAppError', error)
}
