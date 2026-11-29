import { describe, expect, it } from 'vitest'
import { safeRedirectTarget } from './redirect'

describe('safeRedirectTarget', () => {
  it('menerima path internal', () => {
    expect(safeRedirectTarget('/kontak?x=1')).toBe('/kontak?x=1')
  })
  it('menolak // , URL absolut, dan non-string', () => {
    expect(safeRedirectTarget('//evil.com')).toBeNull()
    expect(safeRedirectTarget('https://evil.com')).toBeNull()
    expect(safeRedirectTarget(undefined)).toBeNull()
    expect(safeRedirectTarget(null)).toBeNull()
    expect(safeRedirectTarget('/\\evil')).toBeNull()
  })
  it('query array: ambil elemen pertama', () => {
    expect(safeRedirectTarget(['/kontak', '/x'])).toBe('/kontak')
    expect(safeRedirectTarget(['//evil'])).toBeNull()
  })
  it('/login diterima oleh util (guard yang mengalihkan user yang sudah masuk)', () => {
    expect(safeRedirectTarget('/login')).toBe('/login')
  })
})
