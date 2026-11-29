import { Capacitor } from '@capacitor/core'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import type { Contact, ExportResult, Transaction } from '../types'
import { buildTransactionsCsv, csvFileName } from '../utils/csv'
import { AppError } from '../utils/errors'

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

const CSV_PREFIX = 'utang-piutang-'

/** Hapus CSV ekspor milik app di Directory.Cache. Best-effort; web: no-op. */
export async function clearExportCache(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  try {
    const { files } = await Filesystem.readdir({ path: '', directory: Directory.Cache })
    await Promise.all(
      files
        .filter((f) => f.name.startsWith(CSV_PREFIX) && f.name.endsWith('.csv'))
        .map((f) => Filesystem.deleteFile({ path: f.name, directory: Directory.Cache }).catch(() => {})),
    )
  } catch (error) {
    console.warn('[export] clearExportCache dilewati', error)
  }
}

function isShareCancel(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '')
  return /cancel/i.test(message)
}

function downloadInBrowser(content: string, fileName: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export const exportService: ExportService = {
  async exportTransactionsCsv(transactions, contactsById, now = new Date()) {
    const fileName = csvFileName(now)
    const content = buildTransactionsCsv(transactions, contactsById)
    const result = (method: ExportResult['method']): ExportResult => ({
      fileName,
      rowCount: transactions.length,
      method,
    })

    if (!Capacitor.isNativePlatform()) {
      try {
        downloadInBrowser(content, fileName)
      } catch (error) {
        throw new AppError('export/failed', 'Gagal mengekspor data. Silakan coba lagi.', { cause: error })
      }
      return result('download')
    }

    let uri: string
    await clearExportCache()
    try {
      const written = await Filesystem.writeFile({
        path: fileName,
        data: content,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      })
      uri = written.uri
    } catch (error) {
      throw new AppError('export/failed', 'Gagal mengekspor data. Silakan coba lagi.', { cause: error })
    }
    try {
      await Share.share({ title: fileName, dialogTitle: 'Bagikan CSV', files: [uri] })
    } catch (error) {
      if (!isShareCancel(error)) {
        throw new AppError('export/failed', 'Gagal membagikan file. Silakan coba lagi.', { cause: error })
      }
    }
    return result('share')
  },
}
