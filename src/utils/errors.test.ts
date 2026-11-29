import { describe, expect, it } from 'vitest'
import { AppError, isAppError, toAppError } from './errors'

describe('toAppError', () => {
  it.each([
    ['permission-denied', 'permission-denied'],
    ['firestore/permission-denied', 'permission-denied'],
    ['unavailable', 'offline'],
    ['auth/network-request-failed', 'offline'],
    ['not-found', 'not-found'],
    ['auth/requires-recent-login', 'auth/requires-recent-login'],
    ['auth/popup-closed-by-user', 'auth/cancelled'],
    ['auth/cancelled-popup-request', 'auth/cancelled'],
    ['auth/invalid-credential', 'auth/failed'],
    ['auth/whatever', 'auth/failed'],
    ['internal', 'unknown'],
  ])('code %s -> %s', (code, expected) => {
    const e = toAppError({ code, message: 'x' })
    expect(e.code).toBe(expected)
    expect(e.message.length).toBeGreaterThan(0)
    expect(isAppError(e)).toBe(true)
  })

  it('pesan plugin mengandung cancel -> auth/cancelled', () => {
    expect(toAppError(new Error('User Cancelled the sign in')).code).toBe('auth/cancelled')
    expect(toAppError({ code: 'SIGN_IN_CANCELED', message: 'x' }).code).toBe('auth/cancelled')
    expect(toAppError({ code: 'cancelled', message: 'Firestore op cancelled' }).code).toBe('unknown')
    expect(toAppError(new Error('request canceled')).code).toBe('unknown')
  })

  it('AppError dikembalikan apa adanya', () => {
    const e = new AppError('offline', 'x')
    expect(toAppError(e)).toBe(e)
  })

  it('selain itu unknown, menyimpan cause', () => {
    const raw = new Error('boom')
    const e = toAppError(raw)
    expect(e.code).toBe('unknown')
    expect(e.cause).toBe(raw)
    for (const v of [null, undefined, 5, 'str', {}]) {
      const r = toAppError(v)
      expect(r.code === 'unknown' || r.code === 'auth/cancelled').toBe(true)
      expect(r.message).not.toBe('')
    }
  })
})
