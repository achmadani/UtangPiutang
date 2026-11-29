import { App } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import type { RouteLocationRaw, Router } from 'vue-router'
import { runBackHandlers } from '../composables/useBackHandler'

export type BackAction =
  | { type: 'exit' }
  | { type: 'back' }
  | { type: 'replace'; to: RouteLocationRaw }

const TAB_ROOTS = ['transactions', 'report', 'contacts', 'settings']

/** Parent logis untuk halaman non-tab saat tidak ada riwayat. */
function parentOf(name: string, params: Record<string, unknown>, query: Record<string, unknown>): RouteLocationRaw {
  switch (name) {
    case 'transaction-detail':
    case 'transaction-new':
      if (name === 'transaction-new' && typeof query.contactId === 'string') {
        return { name: 'contact-detail', params: { id: query.contactId } }
      }
      return { name: 'transactions' }
    case 'transaction-edit':
      return { name: 'transaction-detail', params: { id: String(params.id) } }
    case 'contact-detail':
    case 'contact-new':
      return { name: 'contacts' }
    case 'contact-edit':
      return { name: 'contact-detail', params: { id: String(params.id) } }
    default:
      return { name: 'dashboard' }
  }
}

export interface BackContext {
  routeName: string | null
  params?: Record<string, unknown>
  query?: Record<string, unknown>
  hasHistory: boolean
}

/** Keputusan murni untuk back saat tidak ada dialog yang menangani. */
export function decideBackAction(ctx: BackContext): BackAction {
  const name = ctx.routeName ?? ''
  if (name === 'dashboard' || name === 'login') return { type: 'exit' }
  if (TAB_ROOTS.includes(name)) return { type: 'replace', to: { name: 'dashboard' } }
  if (ctx.hasHistory) return { type: 'back' }
  return { type: 'replace', to: parentOf(name, ctx.params ?? {}, ctx.query ?? {}) }
}

export function setupAndroidBack(router: Router): void {
  if (Capacitor.getPlatform() !== 'android') return
  void App.addListener('backButton', () => {
    if (runBackHandlers()) return
    const route = router.currentRoute.value
    const action = decideBackAction({
      routeName: route.name == null ? null : String(route.name),
      params: route.params,
      query: route.query,
      hasHistory: Boolean(window.history.state?.back),
    })
    if (action.type === 'exit') void App.exitApp()
    else if (action.type === 'back') router.back()
    else void router.replace(action.to)
  })
}
