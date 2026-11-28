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
import { notImplemented } from './notImplemented'

/**
 * Validasi sisi klien. Aturannya HARUS cermin firestore.rules (lihat src/utils/limits.ts).
 * Pesan error Bahasa Indonesia, mis. 'Nama wajib diisi', 'Nominal harus lebih dari 0'.
 */

/** name trim 1..NAME_MAX; phone 0..PHONE_MAX & PHONE_PATTERN; note 0..NOTE_MAX. */
export function validateContactInput(input: ContactInput): ValidationResult<ContactField> {
  return notImplemented('validateContactInput', input)
}

/**
 * contactId tidak kosong; type enum; isValidAmount(amount); date valid;
 * dueDate null atau valid dan >= date; note <= NOTE_MAX.
 * Jika `paidAmount` > 0 (mode edit): amount wajib >= paidAmount
 * ('Nominal tidak boleh lebih kecil dari yang sudah dibayar').
 */
export function validateTransactionInput(
  input: TransactionInput,
  context: { paidAmount: number },
): ValidationResult<TransactionField> {
  return notImplemented('validateTransactionInput', input, context)
}

/**
 * isValidAmount(amount); amount <= remaining ('Melebihi sisa Rp x');
 * remaining 0 -> error 'Transaksi sudah lunas'; date valid; note <= NOTE_MAX.
 */
export function validatePaymentInput(
  input: PaymentInput,
  context: { remaining: number; transactionDate: DateString },
): ValidationResult<PaymentField> {
  return notImplemented('validatePaymentInput', input, context)
}
