import type { TransactionStatus, TransactionType } from '../types'

export const TRANSACTION_TYPES: readonly TransactionType[] = ['utang', 'piutang']
export const TRANSACTION_STATUSES: readonly TransactionStatus[] = [
  'belum_lunas',
  'lunas_sebagian',
  'lunas',
]

export const TYPE_LABEL: Record<TransactionType, string> = {
  utang: 'Utang',
  piutang: 'Piutang',
}

export const STATUS_LABEL: Record<TransactionStatus, string> = {
  belum_lunas: 'Belum Lunas',
  lunas_sebagian: 'Lunas Sebagian',
  lunas: 'Lunas',
}
