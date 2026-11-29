import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SummaryCards from './SummaryCards.vue'

const base = { totalUtang: 0, totalPiutang: 0, saldoBersih: 0, activeUtangCount: 0, activePiutangCount: 0 }

describe('SummaryCards', () => {
  it('saldo positif: hijau dan label piutang', () => {
    const w = mount(SummaryCards, { props: { summary: { ...base, totalPiutang: 500000, saldoBersih: 500000 } } })
    expect(w.text()).toContain('Posisi Anda: lebih banyak piutang')
    expect(w.get('[data-testid=saldo-card]').classes()).toContain('bg-emerald-700')
  })

  it('saldo negatif: merah, nominal tanpa tanda minus', () => {
    const w = mount(SummaryCards, { props: { summary: { ...base, totalUtang: 750000, saldoBersih: -750000 } } })
    expect(w.text()).toContain('Posisi Anda: lebih banyak utang')
    expect(w.get('[data-testid=saldo-card]').classes()).toContain('bg-red-600')
    expect(w.get('[data-testid=saldo-card]').text()).toContain('750.000')
    expect(w.get('[data-testid=saldo-card]').text()).not.toContain('-')
  })
})
