import { reactive } from 'vue'

export type ToastKind = 'success' | 'error' | 'info'
export interface ToastItem {
  id: number
  kind: ToastKind
  message: string
}

const toasts = reactive<ToastItem[]>([])
let seq = 0

function dismiss(id: number): void {
  const i = toasts.findIndex((t) => t.id === id)
  if (i >= 0) toasts.splice(i, 1)
}

function push(kind: ToastKind, message: string, durationMs: number): number {
  const id = ++seq
  toasts.push({ id, kind, message })
  if (toasts.length > 3) toasts.splice(0, toasts.length - 3)
  setTimeout(() => dismiss(id), durationMs)
  return id
}

/** State toast global (modul-level); ToastHost di App.vue merender `toasts`. */
export function useToast() {
  return {
    toasts,
    dismiss,
    success: (message: string) => push('success', message, 2500),
    error: (message: string) => push('error', message, 5000),
    info: (message: string) => push('info', message, 3500),
  }
}
