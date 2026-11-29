import { describe, expect, it } from 'vitest'
import type { AppSettings, Contact, Transaction } from '../types'
import { buildReminderPlan, notificationIdFor } from './reminders'

function tx(id: string, over: Partial<Transaction> = {}): Transaction {
  return {
    id,
    contactId: 'c1',
    type: 'utang',
    amount: 100000,
    paidAmount: 25000,
    date: '2026-11-01',
    dueDate: null,
    note: '',
    status: 'belum_lunas',
    createdAt: new Date(0),
    updatedAt: new Date(0),
    pending: false,
    ...over,
  }
}
const contacts = new Map<string, Contact>([
  ['c1', { id: 'c1', name: 'Budi', phone: '', note: '', createdAt: new Date(0), updatedAt: new Date(0), pending: false }],
])
const settings: AppSettings = { version: 1, notificationsEnabled: true, reminderHour: 8, dueSoonDays: 7, theme: 'system' }
const now = new Date(2026, 10, 28, 10, 0)

describe('notificationIdFor', () => {
  it('deterministik dan h = h_minus_1 + 1', () => {
    expect(notificationIdFor('abc', 'h')).toBe(notificationIdFor('abc', 'h'))
    expect(notificationIdFor('abc', 'h')).toBe(notificationIdFor('abc', 'h_minus_1') + 1)
  })
  it('nilai tetap (FNV-1a)', () => {
    // fnv1a32('') = 0x811c9dc5 = 2166136261 -> % 1e9 = 166136261 -> *2 + 1
    expect(notificationIdFor('', 'h_minus_1')).toBe(332272523)
    expect(notificationIdFor('', 'h')).toBe(332272524)
  })
  it('rentang 1..2_000_000_000 untuk 1000 id', () => {
    const seen = new Set<number>()
    for (let i = 0; i < 1000; i++) {
      const id = `${Math.random().toString(36).slice(2)}${i}`
      for (const k of ['h_minus_1', 'h'] as const) {
        const n = notificationIdFor(id, k)
        expect(Number.isInteger(n)).toBe(true)
        expect(n).toBeGreaterThanOrEqual(1)
        expect(n).toBeLessThanOrEqual(2_000_000_000)
        seen.add(n)
      }
    }
    expect(seen.size).toBe(2000)
  })
  it('id berbeda -> nilai berbeda', () => {
    expect(notificationIdFor('tx1', 'h')).not.toBe(notificationIdFor('tx2', 'h'))
  })
})

describe('buildReminderPlan', () => {
  it('due 2 hari lagi -> H-1 dan H', () => {
    const plan = buildReminderPlan([tx('t', { dueDate: '2026-11-30' })], contacts, settings, now)
    expect(plan).toHaveLength(2)
    expect(plan[0]).toMatchObject({
      id: notificationIdFor('t', 'h_minus_1'),
      transactionId: 't',
      kind: 'h_minus_1',
      title: 'Jatuh tempo besok',
      body: 'Utang ke Budi sisa Rp 75.000 jatuh tempo besok.',
    })
    expect(plan[0]!.at).toEqual(new Date(2026, 10, 29, 8, 0))
    expect(plan[1]).toMatchObject({
      kind: 'h',
      title: 'Jatuh tempo hari ini',
      body: 'Utang ke Budi sisa Rp 75.000 jatuh tempo hari ini.',
    })
    expect(plan[1]!.at).toEqual(new Date(2026, 10, 30, 8, 0))
  })
  it('piutang & kontak hilang', () => {
    const plan = buildReminderPlan(
      [tx('t', { type: 'piutang', contactId: 'ghost', dueDate: '2026-11-29' })],
      contacts,
      settings,
      now,
    )
    expect(plan).toHaveLength(1)
    expect(plan[0]!.body).toBe('Piutang dari kontak sisa Rp 75.000 jatuh tempo hari ini.')
  })
  it('due besok: H-1 sudah lewat -> hanya H', () => {
    const plan = buildReminderPlan([tx('t', { dueDate: '2026-11-29' })], contacts, settings, now)
    expect(plan.map((p) => p.kind)).toEqual(['h'])
  })
  it('due hari ini jam 08:00 sudah lewat -> kosong', () => {
    expect(buildReminderPlan([tx('t', { dueDate: '2026-11-28' })], contacts, settings, now)).toEqual([])
  })
  it('at tepat sama dengan now dilewati', () => {
    const at = new Date(2026, 10, 29, 8, 0)
    const plan = buildReminderPlan([tx('t', { dueDate: '2026-11-30' })], contacts, settings, at)
    expect(plan.map((p) => p.kind)).toEqual(['h'])
  })
  it('lunas / tanpa dueDate -> kosong', () => {
    expect(
      buildReminderPlan(
        [tx('a', { dueDate: '2026-12-10', paidAmount: 100000 }), tx('b', { dueDate: null })],
        contacts,
        settings,
        now,
      ),
    ).toEqual([])
  })
  it('notificationsEnabled false -> []', () => {
    expect(
      buildReminderPlan([tx('t', { dueDate: '2026-12-10' })], contacts, { ...settings, notificationsEnabled: false }, now),
    ).toEqual([])
  })
  it('reminderHour dipakai', () => {
    const plan = buildReminderPlan([tx('t', { dueDate: '2026-12-10' })], contacts, { ...settings, reminderHour: 20 }, now)
    expect(plan[0]!.at.getHours()).toBe(20)
  })
  it('lebih dari 60 kandidat -> 60 terdekat, urut', () => {
    const list: Transaction[] = []
    for (let i = 0; i < 40; i++) list.push(tx(`t${i}`, { dueDate: `2027-01-${String((i % 28) + 1).padStart(2, '0')}` }))
    const plan = buildReminderPlan(list, contacts, settings, now)
    expect(plan).toHaveLength(60)
    for (let i = 1; i < plan.length; i++) {
      expect(plan[i]!.at.getTime()).toBeGreaterThanOrEqual(plan[i - 1]!.at.getTime())
    }
    const all = buildReminderPlan(list, contacts, settings, now).at(-1)!.at
    expect(all.getTime()).toBeLessThanOrEqual(new Date(2027, 0, 28, 8).getTime())
  })
  it('tidak memutasi input', () => {
    const list = [tx('t', { dueDate: '2026-12-10' })]
    const copy = JSON.stringify(list)
    buildReminderPlan(list, contacts, settings, now)
    expect(JSON.stringify(list)).toBe(copy)
  })
})
