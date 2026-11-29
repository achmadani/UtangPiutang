import { reactive, ref } from 'vue'
import type {
  Transaction,
  TransactionField,
  TransactionInput,
  TransactionType,
  TransactionUpdateInput,
} from '../types'
import { todayString } from '../utils/date'
import { validateTransactionInput } from '../utils/validation'

export interface TransactionFormState {
  contactId: string
  type: TransactionType
  amount: number | null
  date: string
  /** '' = tanpa jatuh tempo. */
  dueDate: string
  note: string
}

/** State & validasi form transaksi (tambah/ubah). Tidak memanggil service. */
export function useTransactionForm(initial?: Partial<TransactionFormState>) {
  const form = reactive<TransactionFormState>({
    contactId: '',
    type: 'piutang',
    amount: null,
    date: todayString(),
    dueDate: '',
    note: '',
    ...initial,
  })
  const errors = ref<Partial<Record<TransactionField, string>>>({})

  /** Isi form dari transaksi yang ada (mode ubah). */
  function load(tx: Transaction): void {
    form.contactId = tx.contactId
    form.type = tx.type
    form.amount = tx.amount
    form.date = tx.date
    form.dueDate = tx.dueDate ?? ''
    form.note = tx.note
    errors.value = {}
  }

  function toInput(): TransactionInput {
    return {
      contactId: form.contactId,
      type: form.type,
      amount: form.amount ?? 0,
      date: form.date,
      dueDate: form.dueDate === '' ? null : form.dueDate,
      note: form.note.trim(),
    }
  }

  /** @param paidAmount jumlah yang sudah dibayar (0 untuk transaksi baru). */
  function validate(paidAmount = 0): boolean {
    const result = validateTransactionInput(toInput(), { paidAmount })
    errors.value = result.ok ? {} : result.errors
    return result.ok
  }

  /** Hanya field yang berbeda dari transaksi saat ini. */
  function changes(current: Transaction): TransactionUpdateInput {
    const input = toInput()
    const diff: TransactionUpdateInput = {}
    if (input.contactId !== current.contactId) diff.contactId = input.contactId
    if (input.type !== current.type) diff.type = input.type
    if (input.amount !== current.amount) diff.amount = input.amount
    if (input.date !== current.date) diff.date = input.date
    if (input.dueDate !== current.dueDate) diff.dueDate = input.dueDate
    if (input.note !== current.note) diff.note = input.note
    return diff
  }

  return { form, errors, load, toInput, validate, changes }
}
