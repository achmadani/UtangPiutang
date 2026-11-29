import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import ContactBalanceText from './ContactBalanceText.vue'

const text = (balance: number, transactionCount: number) =>
  mount(ContactBalanceText, { props: { balance, transactionCount } }).text()

describe('ContactBalanceText', () => {
  it('saldo negatif -> Anda berutang', () => {
    expect(text(-1250000, 2)).toBe('Anda berutang Rp 1.250.000')
  })
  it('saldo positif -> Berutang ke Anda', () => {
    expect(text(5000, 1)).toBe('Berutang ke Anda Rp 5.000')
  })
  it('nol dengan transaksi -> Lunas', () => {
    expect(text(0, 3)).toBe('Lunas')
  })
  it('tanpa transaksi -> Belum ada transaksi', () => {
    expect(text(0, 0)).toBe('Belum ada transaksi')
  })
})
