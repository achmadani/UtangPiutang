import { computed, onScopeDispose, ref, watch } from 'vue'
import { useRoute, useRouter, type LocationQuery, type LocationQueryRaw } from 'vue-router'
import type { StatusFilter, TransactionFilter, TransactionSort, TypeFilter } from '../types'
import { isValidDateString } from '../utils/date'
import { DEFAULT_FILTER } from '../utils/filter'

const TYPES: readonly TypeFilter[] = ['semua', 'utang', 'piutang']
const STATUSES: readonly StatusFilter[] = ['semua', 'aktif', 'belum_lunas', 'lunas_sebagian', 'lunas']
const SORTS: readonly TransactionSort[] = ['date_desc', 'date_asc', 'due_asc', 'amount_desc', 'remaining_desc']
const MAX_QUERY_LENGTH = 100
const FILTER_KEYS = ['q', 'jenis', 'status', 'dari', 'sampai', 'kontak', 'urut'] as const

function first(value: LocationQuery[string] | undefined): string | null {
  const v = Array.isArray(value) ? value[0] : value
  return typeof v === 'string' ? v : null
}

function pick<T extends string>(raw: string | null, allowed: readonly T[], fallback: T): T {
  return raw != null && (allowed as readonly string[]).includes(raw) ? (raw as T) : fallback
}

function pickDate(raw: string | null): string | null {
  return raw != null && isValidDateString(raw) ? raw : null
}

/** Query URL -> filter. Nilai tidak valid diabaikan (jatuh ke default). */
export function parseFilterQuery(query: LocationQuery): TransactionFilter {
  const kontak = first(query.kontak)?.trim() ?? ''
  return {
    query: (first(query.q) ?? '').slice(0, MAX_QUERY_LENGTH),
    type: pick(first(query.jenis), TYPES, DEFAULT_FILTER.type),
    status: pick(first(query.status), STATUSES, DEFAULT_FILTER.status),
    dateFrom: pickDate(first(query.dari)),
    dateTo: pickDate(first(query.sampai)),
    contactId: kontak && kontak.length <= 128 ? kontak : null,
    sort: pick(first(query.urut), SORTS, DEFAULT_FILTER.sort),
  }
}

/** Filter -> query URL. Hanya nilai non-default yang ditulis. */
export function serializeFilterQuery(filter: TransactionFilter): Record<string, string> {
  const out: Record<string, string> = {}
  const q = filter.query.trim()
  if (q) out.q = q
  if (filter.type !== DEFAULT_FILTER.type) out.jenis = filter.type
  if (filter.status !== DEFAULT_FILTER.status) out.status = filter.status
  if (filter.dateFrom) out.dari = filter.dateFrom
  if (filter.dateTo) out.sampai = filter.dateTo
  if (filter.contactId) out.kontak = filter.contactId
  if (filter.sort !== DEFAULT_FILTER.sort) out.urut = filter.sort
  return out
}

/** Jumlah kriteria aktif (tidak termasuk urutan). */
export function countActiveFilters(filter: TransactionFilter): number {
  return (
    (filter.query.trim() ? 1 : 0) +
    (filter.type !== 'semua' ? 1 : 0) +
    (filter.status !== 'semua' ? 1 : 0) +
    (filter.dateFrom ? 1 : 0) +
    (filter.dateTo ? 1 : 0) +
    (filter.contactId ? 1 : 0)
  )
}

/**
 * Filter transaksi yang disinkronkan ke query URL (router.replace, sehingga
 * tombol back dari detail kembali ke daftar dengan filter yang sama).
 */
export function useTransactionFilter(debounceMs = 250) {
  const route = useRoute()
  const router = useRouter()

  const filter = computed(() => parseFilterQuery(route.query))
  const activeCount = computed(() => countActiveFilters(filter.value))

  // Kotak cari lokal (agar mengetik tidak tersendat), disinkron ke URL dengan debounce.
  const searchText = ref(filter.value.query)
  let timer: ReturnType<typeof setTimeout> | undefined

  function cancelTimer(): void {
    clearTimeout(timer)
    timer = undefined
  }

  function writeQuery(next: TransactionFilter): void {
    const rest: LocationQueryRaw = { ...route.query }
    for (const k of FILTER_KEYS) delete rest[k]
    void router.replace({ query: { ...rest, ...serializeFilterQuery(next) } })
  }

  function update(patch: Partial<TransactionFilter>): void {
    cancelTimer()
    writeQuery({ ...filter.value, query: searchText.value, ...patch })
  }

  function reset(): void {
    cancelTimer()
    searchText.value = ''
    writeQuery({ ...DEFAULT_FILTER, sort: filter.value.sort })
  }

  watch(searchText, (text) => {
    if (text === filter.value.query) return
    cancelTimer()
    timer = setTimeout(() => {
      timer = undefined
      writeQuery({ ...filter.value, query: text })
    }, debounceMs)
  })

  // URL berubah dari luar (back/forward, reset) -> samakan kotak cari.
  watch(
    () => filter.value.query,
    (q) => {
      if (q !== searchText.value && timer === undefined) searchText.value = q
    },
  )

  onScopeDispose(cancelTimer)

  return { filter, searchText, activeCount, update, reset }
}
