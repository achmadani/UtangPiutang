import { describe, expect, it, vi } from 'vitest'
import { backHandlerCount, registerBackHandler, runBackHandlers } from './useBackHandler'

describe('back handler registry', () => {
  it('kosong -> false', () => {
    expect(runBackHandlers()).toBe(false)
  })
  it('LIFO: handler teratas dulu, berhenti jika menangani', () => {
    const calls: string[] = []
    const off1 = registerBackHandler(() => (calls.push('a'), true))
    const off2 = registerBackHandler(() => (calls.push('b'), true))
    expect(runBackHandlers()).toBe(true)
    expect(calls).toEqual(['b'])
    off2()
    expect(runBackHandlers()).toBe(true)
    expect(calls).toEqual(['b', 'a'])
    off1()
    expect(backHandlerCount()).toBe(0)
  })
  it('lanjut ke bawah jika handler atas mengembalikan false', () => {
    const lower = vi.fn(() => true)
    const off1 = registerBackHandler(lower)
    const off2 = registerBackHandler(() => false)
    expect(runBackHandlers()).toBe(true)
    expect(lower).toHaveBeenCalledOnce()
    off1(); off2()
  })
  it('unregister ganda aman', () => {
    const off = registerBackHandler(() => true)
    off(); off()
    expect(runBackHandlers()).toBe(false)
  })
})
