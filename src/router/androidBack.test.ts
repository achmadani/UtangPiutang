import { describe, expect, it } from 'vitest'
import { decideBackAction } from './androidBack'

describe('decideBackAction', () => {
  it('dashboard dan login keluar aplikasi', () => {
    expect(decideBackAction({ routeName: 'dashboard', hasHistory: true })).toEqual({ type: 'exit' })
    expect(decideBackAction({ routeName: 'login', hasHistory: false })).toEqual({ type: 'exit' })
  })
  it.each(['transactions', 'report', 'contacts', 'settings'])('tab %s ke dashboard', (name) => {
    expect(decideBackAction({ routeName: name, hasHistory: true })).toEqual({ type: 'replace', to: { name: 'dashboard' } })
  })
  it('halaman lain dengan riwayat -> router.back', () => {
    expect(decideBackAction({ routeName: 'transaction-detail', hasHistory: true })).toEqual({ type: 'back' })
  })
  it('tanpa riwayat -> parent', () => {
    const d = (routeName: string, params = {}, query = {}) =>
      decideBackAction({ routeName, params, query, hasHistory: false })
    expect(d('transaction-detail', { id: 'a' })).toEqual({ type: 'replace', to: { name: 'transactions' } })
    expect(d('transaction-new')).toEqual({ type: 'replace', to: { name: 'transactions' } })
    expect(d('transaction-new', {}, { contactId: 'c1' })).toEqual({ type: 'replace', to: { name: 'contact-detail', params: { id: 'c1' } } })
    expect(d('transaction-edit', { id: 'a' })).toEqual({ type: 'replace', to: { name: 'transaction-detail', params: { id: 'a' } } })
    expect(d('contact-detail', { id: 'c' })).toEqual({ type: 'replace', to: { name: 'contacts' } })
    expect(d('contact-new')).toEqual({ type: 'replace', to: { name: 'contacts' } })
    expect(d('contact-edit', { id: 'c' })).toEqual({ type: 'replace', to: { name: 'contact-detail', params: { id: 'c' } } })
  })
  it('route tidak dikenal tanpa riwayat -> dashboard', () => {
    expect(decideBackAction({ routeName: null, hasHistory: false })).toEqual({ type: 'replace', to: { name: 'dashboard' } })
  })
})
