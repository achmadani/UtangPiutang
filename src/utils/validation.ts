import type {
  ContactField,
  ContactInput,
  DateString,
  PaymentField,
  PaymentInput,
  TransactionField,
  TransactionInput,
  ValidationResult,
} from '../types'
import { AppError } from './errors'
import { isValidDateString } from './date'
import { formatRupiah } from './format'
import { NAME_MAX, NOTE_MAX, PHONE_MAX, PHONE_PATTERN } from './limits'
import { TRANSACTION_TYPES } from './labels'
import { isValidAmount } from './money'

/**
 * Validasi sisi klien. Aturannya HARUS cermin firestore.rules (lihat src/utils/limits.ts).
 */

function result<F extends string>(errors: Partial<Record<F, string>>): ValidationResult<F> {
  return Object.keys(errors).length === 0 ? { ok: true } : { ok: false, errors }
}

/** name trim 1..NAME_MAX; phone 0..PHONE_MAX & PHONE_PATTERN; note 0..NOTE_MAX. */
export function validateContactInput(input: ContactInput): ValidationResult<ContactField> {
  const errors: Partial<Record<ContactField, string>> = {}
  const name = typeof input.name === 'string' ? input.name.trim() : ''
  if (name.length === 0) errors.name = 'Nama wajib diisi'
  else if (name.length > NAME_MAX) errors.name = `Nama maksimal ${NAME_MAX} karakter`

  const phone = typeof input.phone === 'string' ? input.phone : ''
  if (phone.length > PHONE_MAX) errors.phone = `Nomor HP maksimal ${PHONE_MAX} karakter`
  else if (!PHONE_PATTERN.test(phone))
    errors.phone = 'Nomor HP hanya boleh berisi angka, +, -, (, ), dan spasi'

  const note = typeof input.note === 'string' ? input.note : ''
  if (note.length > NOTE_MAX) errors.note = `Catatan maksimal ${NOTE_MAX} karakter`
  return result(errors)
}

/**
 * contactId tidak kosong; type enum; isValidAmount(amount); date valid;
 * dueDate null atau valid dan >= date; note <= NOTE_MAX.
 * Jika `paidAmount` > 0 (mode edit): amount wajib >= paidAmount.
 */
export function validateTransactionInput(
  input: TransactionInput,
  context: { paidAmount: number },
): ValidationResult<TransactionField> {
  const errors: Partial<Record<TransactionField, string>> = {}
  if (typeof input.contactId !== 'string' || input.contactId.trim().length === 0)
    errors.contactId = 'Kontak wajib dipilih'
  if (!TRANSACTION_TYPES.includes(input.type)) errors.type = 'Jenis tidak valid'

  if (!isValidAmount(input.amount)) errors.amount = 'Nominal harus lebih dari 0'
  else if (context.paidAmount > 0 && input.amount < context.paidAmount)
    errors.amount = 'Nominal tidak boleh lebih kecil dari yang sudah dibayar'

  const dateOk = isValidDateString(input.date)
  if (!dateOk) errors.date = 'Tanggal tidak valid'

  if (input.dueDate != null) {
    if (!isValidDateString(input.dueDate)) errors.dueDate = 'Tanggal jatuh tempo tidak valid'
    else if (dateOk && input.dueDate < input.date)
      errors.dueDate = 'Jatuh tempo tidak boleh sebelum tanggal transaksi'
  }

  if (typeof input.note === 'string' && input.note.length > NOTE_MAX)
    errors.note = `Catatan maksimal ${NOTE_MAX} karakter`
  return result(errors)
}

/**
 * isValidAmount(amount); amount <= remaining ('Melebihi sisa Rp x');
 * remaining 0 -> error 'Transaksi sudah lunas'; date valid; note <= NOTE_MAX.
 */
export function validatePaymentInput(
  input: PaymentInput,
  context: { remaining: number; transactionDate: DateString },
): ValidationResult<PaymentField> {
  const errors: Partial<Record<PaymentField, string>> = {}
  if (context.remaining <= 0) errors.amount = 'Transaksi sudah lunas'
  else if (!isValidAmount(input.amount)) errors.amount = 'Nominal harus lebih dari 0'
  else if (input.amount > context.remaining)
    errors.amount = `Melebihi sisa ${formatRupiah(context.remaining)}`

  if (!isValidDateString(input.date)) errors.date = 'Tanggal tidak valid'
  else if (input.date < context.transactionDate)
    errors.date = 'Tanggal bayar tidak boleh sebelum tanggal transaksi'

  if (typeof input.note === 'string' && input.note.length > NOTE_MAX)
    errors.note = `Catatan maksimal ${NOTE_MAX} karakter`
  return result(errors)
}

/** Lempar AppError('validation') berisi pesan error pertama jika hasil validasi tidak ok. */
export function assertOk(result: ValidationResult<string>, fallback = 'Data tidak valid'): void {
  if (!result.ok) {
    throw new AppError('validation', Object.values(result.errors)[0] ?? fallback)
  }
}
