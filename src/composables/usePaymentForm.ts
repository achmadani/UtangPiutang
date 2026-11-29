import { reactive, ref } from 'vue'
import type { PaymentField, PaymentInput } from '../types'
import { todayString } from '../utils/date'
import { validatePaymentInput } from '../utils/validation'

export interface PaymentContext {
  remaining: number
  transactionDate: string
}

/** State & validasi form pembayaran. `context` dibaca saat validasi (selalu nilai terbaru). */
export function usePaymentForm(context: () => PaymentContext) {
  const form = reactive<{ amount: number | null; date: string; note: string }>({
    amount: null,
    date: todayString(),
    note: '',
  })
  const errors = ref<Partial<Record<PaymentField, string>>>({})

  function toInput(): PaymentInput {
    return { amount: form.amount ?? 0, date: form.date, note: form.note.trim() }
  }

  function validate(): boolean {
    const result = validatePaymentInput(toInput(), context())
    errors.value = result.ok ? {} : result.errors
    return result.ok
  }

  /** Tombol "Lunasi": isi nominal = sisa. */
  function payInFull(): void {
    form.amount = context().remaining
    errors.value = {}
  }

  function reset(): void {
    form.amount = null
    form.date = todayString()
    form.note = ''
    errors.value = {}
  }

  return { form, errors, toInput, validate, payInFull, reset }
}
