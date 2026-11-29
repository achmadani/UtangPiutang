import { describe, expect, it } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import { createApp, defineComponent, h, nextTick } from 'vue'
import { parseFilterQuery, serializeFilterQuery, countActiveFilters, useTransactionFilter } from './useTransactionFilter'
import { DEFAULT_FILTER } from '../utils/filter'

describe('parseFilterQuery', () => {
  it('query kosong -> default', () => {
    expect(parseFilterQuery({})).toEqual(DEFAULT_FILTER)
  })

  it('mem-parse semua key valid', () => {
    expect(
      parseFilterQuery({
        q: 'budi', jenis: 'utang', status: 'aktif', dari: '2026-01-01', sampai: '2026-02-28',
        kontak: 'c1', urut: 'due_asc',
      }),
    ).toEqual({
      query: 'budi', type: 'utang', status: 'aktif', dateFrom: '2026-01-01', dateTo: '2026-02-28',
      contactId: 'c1', sort: 'due_asc',
    })
  })

  it('nilai tidak valid diabaikan', () => {
    expect(
      parseFilterQuery({ jenis: 'x', status: 'zzz', dari: '2026-02-30', sampai: 'abc', urut: 'foo', kontak: '  ' }),
    ).toEqual(DEFAULT_FILTER)
  })

  it('nilai array memakai elemen pertama; null diabaikan', () => {
    expect(parseFilterQuery({ jenis: ['piutang', 'utang'], status: [null] }).type).toBe('piutang')
    expect(parseFilterQuery({ status: [null] }).status).toBe('semua')
  })

  it('q dipotong 100 karakter', () => {
    expect(parseFilterQuery({ q: 'a'.repeat(300) }).query).toHaveLength(100)
  })
})

describe('serializeFilterQuery', () => {
  it('default -> objek kosong', () => {
    expect(serializeFilterQuery(DEFAULT_FILTER)).toEqual({})
  })

  it('round trip', () => {
    const f = {
      query: 'budi', type: 'piutang' as const, status: 'lunas' as const, dateFrom: '2026-01-01',
      dateTo: '2026-03-01', contactId: 'c9', sort: 'amount_desc' as const,
    }
    expect(parseFilterQuery(serializeFilterQuery(f))).toEqual(f)
  })

  it('query hanya spasi tidak ditulis', () => {
    expect(serializeFilterQuery({ ...DEFAULT_FILTER, query: '   ' })).toEqual({})
  })
})

describe('countActiveFilters', () => {
  it('urutan tidak dihitung', () => {
    expect(countActiveFilters({ ...DEFAULT_FILTER, sort: 'due_asc' })).toBe(0)
    expect(countActiveFilters({ ...DEFAULT_FILTER, type: 'utang', query: 'x' })).toBe(2)
  })
})

describe('useTransactionFilter', () => {
  async function setup(url: string) {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/transaksi', component: { render: () => null } }],
    })
    await router.push(url)
    let api!: ReturnType<typeof useTransactionFilter>
    const app = createApp(
      defineComponent({
        setup() {
          api = useTransactionFilter(0)
          return () => h('div')
        },
      }),
    )
    app.use(router)
    app.mount(document.createElement('div'))
    return { router, api, app }
  }

  it('membaca dari URL dan update menulis ke URL', async () => {
    const { router, api, app } = await setup('/transaksi?jenis=utang&foo=1')
    expect(api.filter.value.type).toBe('utang')
    api.update({ status: 'lunas' })
    await new Promise((r) => setTimeout(r, 0))
    expect(router.currentRoute.value.query).toEqual({ foo: '1', jenis: 'utang', status: 'lunas' })
    expect(api.activeCount.value).toBe(2)
    app.unmount()
  })

  it('reset menghapus kriteria tapi mempertahankan urutan', async () => {
    const { router, api, app } = await setup('/transaksi?q=a&jenis=utang&urut=due_asc')
    api.reset()
    await new Promise((r) => setTimeout(r, 0))
    expect(router.currentRoute.value.query).toEqual({ urut: 'due_asc' })
    expect(api.searchText.value).toBe('')
    app.unmount()
  })

  it('searchText ditulis ke URL setelah debounce', async () => {
    const { router, api, app } = await setup('/transaksi')
    api.searchText.value = 'budi'
    await nextTick()
    await new Promise((r) => setTimeout(r, 20))
    expect(router.currentRoute.value.query.q).toBe('budi')
    app.unmount()
  })
})
