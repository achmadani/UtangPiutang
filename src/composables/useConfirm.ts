import { reactive } from 'vue'

export interface ConfirmOptions {
  title: string
  message?: string
  confirmText?: string
  cancelText?: string
  /** Tombol konfirmasi merah (aksi merusak). */
  danger?: boolean
}

interface ConfirmState extends Required<Omit<ConfirmOptions, 'message'>> {
  open: boolean
  loading: boolean
  message: string
}

const state = reactive<ConfirmState>({
  open: false,
  loading: false,
  title: '',
  message: '',
  confirmText: 'Ya',
  cancelText: 'Batal',
  danger: false,
})
let resolver: ((value: boolean) => void) | null = null

function settle(value: boolean): void {
  state.open = false
  const r = resolver
  resolver = null
  r?.(value)
}

/** Dialog konfirmasi berbasis promise. Host (ConfirmDialog) ada di App.vue. */
export function useConfirm() {
  function confirm(options: ConfirmOptions): Promise<boolean> {
    if (resolver) settle(false)
    Object.assign(state, {
      title: options.title,
      message: options.message ?? '',
      confirmText: options.confirmText ?? 'Ya',
      cancelText: options.cancelText ?? 'Batal',
      danger: options.danger ?? false,
      open: true,
      loading: false,
    })
    return new Promise<boolean>((resolve) => {
      resolver = resolve
    })
  }
  return { state, setLoading: (v: boolean) => { state.loading = v }, confirm, accept: () => settle(true), cancel: () => settle(false) }
}
