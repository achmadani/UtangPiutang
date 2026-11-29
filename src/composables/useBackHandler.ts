import { onBeforeUnmount, watch, type Ref } from 'vue'

/** Mengembalikan true jika tombol back sudah ditangani (mis. dialog ditutup / sengaja diabaikan). */
export type BackHandler = () => boolean

const stack: BackHandler[] = []

/** Daftarkan handler; handler terakhir didaftarkan dipanggil lebih dulu. Mengembalikan fungsi unregister. */
export function registerBackHandler(handler: BackHandler): () => void {
  stack.push(handler)
  return () => {
    const i = stack.lastIndexOf(handler)
    if (i >= 0) stack.splice(i, 1)
  }
}

/** Panggil handler dari teratas ke bawah sampai ada yang menangani. */
export function runBackHandlers(): boolean {
  for (let i = stack.length - 1; i >= 0; i--) {
    if (stack[i]!()) return true
  }
  return false
}

export function backHandlerCount(): number {
  return stack.length
}

/** Pasang handler hanya selama `active` true (otomatis dilepas saat unmount). */
export function useBackHandler(active: Ref<boolean>, handler: BackHandler): void {
  let off: (() => void) | null = null
  const stop = watch(
    active,
    (on) => {
      off?.()
      off = on ? registerBackHandler(handler) : null
    },
    { immediate: true },
  )
  onBeforeUnmount(() => {
    stop()
    off?.()
    off = null
  })
}
