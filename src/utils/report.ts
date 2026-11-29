import type {
  Contact,
  DateString,
  MonthlyFlowPoint,
  OverdueItem,
  ReportPeriod,
  ReportSummary,
  TopContactItem,
  TopContactsResult,
  Transaction,
  TransactionType,
} from '../types'
import { deriveStatus, remaining } from './calc'

type ReportTx = Pick<Transaction, 'contactId' | 'type' | 'amount' | 'paidAmount' | 'date' | 'dueDate'> &
  Partial<Pick<Transaction, 'id'>>
type ContactLookup = ReadonlyMap<string, Pick<Contact, 'name'>>

export const DELETED_CONTACT_NAME = 'Kontak terhapus'
export const REPORT_PERIODS: readonly ReportPeriod[] = ['semua', 'tahun-ini', '12-bulan']
export const MONTH_LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'] as const

export function isReportPeriod(v: unknown): v is ReportPeriod {
  return typeof v === 'string' && (REPORT_PERIODS as readonly string[]).includes(v)
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

/** 'YYYY-MM' dari 'YYYY-MM-DD' (string, tanpa Date -> bebas zona waktu). */
function monthKeyOf(date: DateString): string {
  return date.slice(0, 7)
}

/** Geser 'YYYY-MM' sebanyak delta bulan. */
function shiftMonth(key: string, delta: number): string {
  const y = Number(key.slice(0, 4))
  const m = Number(key.slice(5, 7)) - 1 + delta
  const year = y + Math.floor(m / 12)
  const month = ((m % 12) + 12) % 12
  return `${String(year).padStart(4, '0')}-${pad2(month + 1)}`
}

function contactName(id: string, contacts: ContactLookup): string {
  const name = contacts.get(id)?.name?.trim()
  return name ? name : DELETED_CONTACT_NAME
}

/**
 * Filter transaksi menurut `date`.
 * - 'semua': semua.
 * - 'tahun-ini': tahun kalender sama dengan today.
 * - '12-bulan': 12 bulan kalender berakhir di bulan today (bulan ini + 11 sebelumnya).
 */
export function periodFilter<T extends Pick<Transaction, 'date'>>(
  transactions: readonly T[],
  periode: ReportPeriod,
  today: DateString,
): T[] {
  if (periode === 'semua') return [...transactions]
  if (periode === 'tahun-ini') {
    const year = today.slice(0, 4)
    return transactions.filter((t) => t.date.slice(0, 4) === year)
  }
  const end = monthKeyOf(today)
  const start = shiftMonth(end, -11)
  return transactions.filter((t) => {
    const k = monthKeyOf(t.date)
    return k >= start && k <= end
  })
}

/** Jumlah bulan yang ditampilkan di grafik arus (maks 12). */
export function monthsForPeriod(periode: ReportPeriod, today: DateString): number {
  return periode === 'tahun-ini' ? Number(today.slice(5, 7)) : 12
}

/** Persen bulat dengan jumlah tepat 100 (largest remainder). Total 0 -> semua 0. */
export function roundedPercents(values: readonly number[]): number[] {
  const total = values.reduce((a, b) => a + b, 0)
  if (total <= 0) return values.map(() => 0)
  const exact = values.map((v) => (v / total) * 100)
  const floors = exact.map(Math.floor)
  let left = 100 - floors.reduce((a, b) => a + b, 0)
  const order = exact
    .map((e, i) => ({ i, frac: e - Math.floor(e) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i)
  for (const { i } of order) {
    if (left <= 0) break
    floors[i] += 1
    left -= 1
  }
  return floors
}

/** Sisa aktif per kontak untuk satu jenis; n teratas + "Lainnya". */
export function topByContact(
  transactions: readonly ReportTx[],
  contactsById: ContactLookup,
  type: TransactionType,
  n = 5,
): TopContactsResult {
  const sums = new Map<string, number>()
  for (const tx of transactions) {
    if (tx.type !== type) continue
    const rem = remaining(tx.amount, tx.paidAmount)
    if (rem <= 0) continue
    sums.set(tx.contactId, (sums.get(tx.contactId) ?? 0) + rem)
  }
  const rows = [...sums.entries()]
    .map(([id, value]) => ({ id, value, name: contactName(id, contactsById) }))
    .sort((a, b) => b.value - a.value || a.name.localeCompare(b.name, 'id') || (a.id < b.id ? -1 : 1))
  const total = rows.reduce((s, r) => s + r.value, 0)
  if (total === 0) return { items: [], other: null, total: 0 }

  const top = rows.slice(0, Math.max(0, n))
  const rest = rows.slice(top.length)
  const otherValue = rest.reduce((s, r) => s + r.value, 0)
  const values = top.map((r) => r.value)
  if (rest.length > 0) values.push(otherValue)
  const pct = roundedPercents(values)

  const items: TopContactItem[] = top.map((r, i) => ({
    contactId: r.id,
    name: r.name,
    value: r.value,
    percent: pct[i],
  }))
  const other: TopContactItem | null =
    rest.length > 0 ? { contactId: null, name: 'Lainnya', value: otherValue, percent: pct[top.length] } : null
  return { items, other, total }
}

/** Utang & piutang baru per bulan untuk `months` bulan berakhir di bulan `today` (urut lama -> baru). */
export function monthlyFlow(
  transactions: readonly ReportTx[],
  months: number,
  today: DateString,
): MonthlyFlowPoint[] {
  const count = Math.max(0, Math.floor(months))
  const end = monthKeyOf(today)
  const points: MonthlyFlowPoint[] = []
  const index = new Map<string, MonthlyFlowPoint>()
  for (let i = count - 1; i >= 0; i--) {
    const key = shiftMonth(end, -i)
    const p: MonthlyFlowPoint = { key, label: MONTH_LABELS[Number(key.slice(5, 7)) - 1], utang: 0, piutang: 0 }
    points.push(p)
    index.set(key, p)
  }
  for (const tx of transactions) {
    const p = index.get(monthKeyOf(tx.date))
    if (!p) continue
    if (tx.type === 'utang') p.utang += tx.amount
    else p.piutang += tx.amount
  }
  return points
}

/** Ranking sisa yang dueDate < today, per kontak per jenis, terbesar dulu. */
export function overdueRanking(
  transactions: readonly ReportTx[],
  contactsById: ContactLookup,
  today: DateString,
  n = 10,
): OverdueItem[] {
  const map = new Map<string, OverdueItem>()
  for (const tx of transactions) {
    if (tx.dueDate == null || tx.dueDate >= today) continue
    const rem = remaining(tx.amount, tx.paidAmount)
    if (rem <= 0) continue
    const key = `${tx.type}|${tx.contactId}`
    const cur = map.get(key)
    if (cur) {
      cur.total += rem
      cur.count += 1
      if (tx.dueDate < cur.oldestDueDate) cur.oldestDueDate = tx.dueDate
    } else {
      map.set(key, {
        contactId: tx.contactId,
        name: contactName(tx.contactId, contactsById),
        type: tx.type,
        total: rem,
        count: 1,
        oldestDueDate: tx.dueDate,
      })
    }
  }
  return [...map.values()]
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, 'id') || (a.type < b.type ? -1 : 1))
    .slice(0, Math.max(0, n))
}

export function reportSummary(transactions: readonly ReportTx[]): ReportSummary {
  let sum = 0
  let paid = 0
  const active = new Set<string>()
  for (const tx of transactions) {
    sum += tx.amount
    if (deriveStatus(tx.amount, tx.paidAmount) === 'lunas') paid += 1
    if (remaining(tx.amount, tx.paidAmount) > 0) active.add(tx.contactId)
  }
  const count = transactions.length
  return {
    transactionCount: count,
    paidCount: paid,
    averageAmount: count === 0 ? 0 : Math.round(sum / count),
    activeContactCount: active.size,
  }
}

function trimDecimal(v: number): string {
  return String(v).replace('.', ',')
}

/** 1500 -> '1,5 rb', 2_000_000 -> '2 jt', 3_500_000_000 -> '3,5 M'. Di bawah 1.000 apa adanya. */
export function formatCompactRupiah(n: number): string {
  const sign = n < 0 ? '-' : ''
  const abs = Math.abs(Math.round(n))
  if (abs < 1000) return `${sign}${abs}`
  const units: Array<[number, string]> = [
    [1e9, 'M'],
    [1e6, 'jt'],
    [1e3, 'rb'],
  ]
  let idx = units.findIndex(([size]) => abs >= size)
  let v = Math.round((abs / units[idx][0]) * 10) / 10
  if (v >= 1000 && idx > 0) {
    idx -= 1
    v = Math.round((abs / units[idx][0]) * 10) / 10
  }
  const [intPart, ...rest] = trimDecimal(v).split(',')
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${sign}${[grouped, ...rest].join(',')} ${units[idx][1]}`
}

/** Tick sumbu Y "bagus": [0, step, 2*step, ...] dengan `count` interval. Max 0 -> skala 0..count. */
export function niceTicks(max: number, count = 4): number[] {
  if (!(max > 0)) return Array.from({ length: count + 1 }, (_, i) => i)
  const raw = max / count
  const pow = Math.pow(10, Math.floor(Math.log10(raw)))
  const f = raw / pow
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pow
  return Array.from({ length: count + 1 }, (_, i) => i * step)
}
