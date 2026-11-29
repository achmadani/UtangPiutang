import { onScopeDispose, watch } from 'vue'
import { expireSession } from './useSessionExpiry'
import { useAuthStore } from '../stores/auth'
import { useContactsStore } from '../stores/contacts'
import { useSettingsStore } from '../stores/settings'
import { useSyncStore } from '../stores/sync'
import { useTransactionsStore } from '../stores/transactions'

/** Mulai listener saat login, hentikan & reset store saat logout. Panggil sekali di App.vue. */
export function useSessionData(): void {
  const auth = useAuthStore()
  const contacts = useContactsStore()
  const transactions = useTransactionsStore()
  const settings = useSettingsStore()
  const sync = useSyncStore()

  sync.watchOnline()
  contacts.onPermissionDenied(expireSession)
  transactions.onPermissionDenied(expireSession)

  watch(
    () => auth.uid,
    (uid) => {
      if (uid) {
        contacts.start(uid)
        transactions.start(uid)
        void settings.load()
      } else {
        contacts.reset()
        transactions.reset()
        settings.reset()
      }
    },
    { immediate: true },
  )

  onScopeDispose(() => {
    contacts.stop()
    transactions.stop()
  })
}
