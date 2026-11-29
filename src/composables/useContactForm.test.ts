import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  back: vi.fn(),
  replace: vi.fn(),
  reportWriteError: vi.fn(),
  uid: 'u1' as string | null,
}))

vi.mock('vue-router', () => ({ useRouter: () => ({ back: m.back, replace: m.replace }) }))
vi.mock('../services/contactService', () => ({
  contactService: { create: m.create, update: m.update },
}))
vi.mock('../stores/auth', () => ({ useAuthStore: () => ({ get uid() { return m.uid } }) }))
vi.mock('../stores/sync', () => ({ useSyncStore: () => ({ reportWriteError: m.reportWriteError }) }))

import { AppError } from '../utils/errors'
import { useContactForm } from './useContactForm'
import { useToast } from './useToast'

describe('useContactForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    Object.values(m).forEach((f) => typeof f === 'function' && 'mockReset' in f && f.mockReset())
    m.uid = 'u1'
    m.create.mockReturnValue({ id: 'n1', committed: new Promise(() => undefined) })
    m.update.mockReturnValue({ id: 'c1', committed: Promise.resolve() })
    useToast().toasts.splice(0)
    window.history.replaceState(null, '')
  })

  it('nama kosong -> error per field, tidak menyimpan', () => {
    const f = useContactForm()
    f.form.name = '  '
    expect(f.submit()).toBe(false)
    expect(f.errors.value.name).toBeTruthy()
    expect(m.create).not.toHaveBeenCalled()
  })

  it('HP tidak valid -> error phone', () => {
    const f = useContactForm()
    f.form.name = 'Budi'
    f.form.phone = 'abc'
    expect(f.submit()).toBe(false)
    expect(f.errors.value.phone).toBeTruthy()
  })

  it('tambah: simpan tanpa menunggu committed, toast, navigasi ke daftar', () => {
    const f = useContactForm()
    f.form.name = ' Budi '
    expect(f.submit()).toBe(true)
    expect(m.create).toHaveBeenCalledWith('u1', { name: 'Budi', phone: '', note: '' })
    expect(useToast().toasts[0]?.message).toBe('Kontak ditambahkan')
    expect(m.replace).toHaveBeenCalledWith({ name: 'contacts' })
  })

  it('ubah: fill lalu update; kembali ke history jika ada', () => {
    window.history.replaceState({ back: '/kontak/c1' }, '')
    const f = useContactForm('c1')
    f.fill({ name: 'Ani', phone: '08', note: '' })
    f.form.note = 'baru'
    expect(f.submit()).toBe(true)
    expect(m.update).toHaveBeenCalledWith('u1', 'c1', { name: 'Ani', phone: '08', note: 'baru' })
    expect(m.back).toHaveBeenCalled()
  })

  it('commit ditolak server -> dilaporkan ke syncStore', async () => {
    m.create.mockReturnValue({ id: 'n1', committed: Promise.reject({ code: 'permission-denied' }) })
    const f = useContactForm()
    f.form.name = 'Budi'
    f.submit()
    await new Promise((r) => setTimeout(r))
    expect(m.reportWriteError).toHaveBeenCalledTimes(1)
  })

  it('service melempar AppError -> toast error, tetap di form', () => {
    m.create.mockImplementation(() => {
      throw new AppError('validation', 'Gagal validasi')
    })
    const f = useContactForm()
    f.form.name = 'Budi'
    expect(f.submit()).toBe(false)
    expect(useToast().toasts[0]?.message).toBe('Gagal validasi')
    expect(m.replace).not.toHaveBeenCalled()
    expect(f.saving.value).toBe(false)
  })

  it('tanpa uid -> tidak menyimpan', () => {
    m.uid = null
    const f = useContactForm()
    f.form.name = 'Budi'
    expect(f.submit()).toBe(false)
    expect(m.create).not.toHaveBeenCalled()
  })
})
