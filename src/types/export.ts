export interface ExportResult {
  fileName: string
  rowCount: number
  /** 'share' = native share sheet, 'download' = unduhan browser (web dev). */
  method: 'share' | 'download'
}
