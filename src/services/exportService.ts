import type { Contact, ExportResult, Transaction } from '../types'
import { notImplemented } from '../utils/notImplemented'

export interface ExportService {
  /**
   * Isi = buildTransactionsCsv(transactions, contactsById), nama = csvFileName(now).
   * Native: Filesystem.writeFile(Directory.Cache, encoding UTF8) -> Share.share({ files: [uri] }).
   * Web: Blob('text/csv;charset=utf-8') + <a download>.
   * Gagal -> AppError('export/failed'). User membatalkan share -> bukan error.
   */
  exportTransactionsCsv(
    transactions: readonly Transaction[],
    contactsById: ReadonlyMap<string, Contact>,
    now?: Date,
  ): Promise<ExportResult>
}

export const exportService: ExportService = {
  exportTransactionsCsv: (transactions, contactsById, now) =>
    notImplemented('exportService.exportTransactionsCsv', transactions, contactsById, now),
}
