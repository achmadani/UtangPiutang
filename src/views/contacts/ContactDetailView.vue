<script setup lang="ts">
import { computed } from 'vue'
import { useWriteTracker } from '../../composables/useWriteTracker'
import { useRoute, useRouter } from 'vue-router'
import ContactSummaryCard from '../../components/contact/ContactSummaryCard.vue'
import PendingDot from '../../components/shared/PendingDot.vue'
import TransactionListItem from '../../components/shared/TransactionListItem.vue'
import ListState from '../../components/shared/ListState.vue'
import AppButton from '../../components/ui/AppButton.vue'
import EmptyState from '../../components/ui/EmptyState.vue'
import { useConfirm } from '../../composables/useConfirm'
import { useHeaderTitle } from '../../composables/useHeaderTitle'
import { useToast } from '../../composables/useToast'
import { contactService } from '../../services/contactService'
import { useAuthStore } from '../../stores/auth'
import { useContactsStore } from '../../stores/contacts'
import { useTransactionsStore } from '../../stores/transactions'
import { contactBalance, contactHasTransactions } from '../../utils/calc'
import { isAppError, toAppError } from '../../utils/errors'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const contacts = useContactsStore()
const transactions = useTransactionsStore()
const track = useWriteTracker()
const toast = useToast()
const { confirm } = useConfirm()

const id = computed(() => String(route.params.id ?? ''))
const contact = computed(() => contacts.byId.get(id.value))
useHeaderTitle(() => contact.value?.name)

/** Detail butuh kontak & transaksi; status gabungan. */
const status = computed(() => {
  if (contacts.status === 'error' || transactions.status === 'error') return 'error' as const
  if (contacts.status === 'ready' && transactions.status === 'ready') return 'ready' as const
  return 'loading' as const
})
const error = computed(() => contacts.error ?? transactions.error)
const notFound = computed(() => status.value === 'ready' && !contact.value)

const balance = computed(() => contactBalance(transactions.items, id.value))
const history = computed(() =>
  transactions.items
    .filter((t) => t.contactId === id.value)
    .slice()
    .sort((a, b) => (a.date === b.date ? b.createdAt.getTime() - a.createdAt.getTime() : a.date < b.date ? 1 : -1)),
)
const telHref = computed(() => (contact.value?.phone ? `tel:${contact.value.phone.replace(/[^\d+]/g, '')}` : ''))

function retry(): void {
  contacts.retry()
  transactions.retry()
}
function back(): void {
  void router.replace({ name: 'contacts' })
}
function edit(): void {
  void router.push({ name: 'contact-edit', params: { id: id.value } })
}
function addTransaction(): void {
  void router.push({ name: 'transaction-new', query: { contactId: id.value } })
}
function openTransaction(txId: string): void {
  void router.push({ name: 'transaction-detail', params: { id: txId } })
}

async function remove(): Promise<void> {
  const c = contact.value
  const uid = auth.uid
  if (!c || !uid) return
  if (transactions.status !== 'ready') {
    toast.error('Data transaksi belum dimuat. Coba lagi sebentar.')
    return
  }
  if (contactHasTransactions(transactions.items, c.id)) {
    toast.error('Kontak masih memiliki transaksi. Hapus atau pindahkan transaksinya dulu.')
    return
  }
  const ok = await confirm({
    title: 'Hapus kontak?',
    message: `Kontak "${c.name}" akan dihapus.`,
    confirmText: 'Hapus',
    danger: true,
  })
  if (!ok) return
  try {
    const handle = contactService.remove(uid, c.id, transactions.items)
    track(handle)
    toast.success('Kontak dihapus')
    back()
  } catch (e) {
    toast.error(isAppError(e) ? e.message : toAppError(e).message)
  }
}
</script>

<template>
  <ListState :status="status" :error="error" @retry="retry">
    <EmptyState v-if="notFound" title="Data tidak ditemukan" description="Kontak ini tidak ada atau sudah dihapus.">
      <AppButton variant="secondary" @click="back">Kembali</AppButton>
    </EmptyState>
    <div v-else-if="contact" class="space-y-4 p-4">
      <Teleport to="#header-actions">
        <div class="flex items-center">
          <button type="button" class="min-h-11 px-3 text-sm font-semibold text-teal-700 dark:text-teal-400" @click="edit">Ubah</button>
          <button type="button" class="min-h-11 px-3 text-sm font-semibold text-red-600 dark:text-red-400" @click="remove">Hapus</button>
        </div>
      </Teleport>

      <section class="space-y-1 rounded-xl bg-white dark:bg-slate-900 p-4 shadow ring-1 ring-slate-200 dark:ring-slate-700">
        <p class="flex items-center gap-1.5 text-lg font-semibold text-slate-900 dark:text-slate-100">
          {{ contact.name }}<PendingDot v-if="contact.pending" />
        </p>
        <p v-if="contact.phone" class="text-sm">
          <a :href="telHref" class="text-teal-700 dark:text-teal-400 underline">{{ contact.phone }}</a>
        </p>
        <p v-if="contact.note" class="whitespace-pre-line text-sm text-slate-600 dark:text-slate-400">{{ contact.note }}</p>
      </section>

      <ContactSummaryCard :balance="balance" />

      <AppButton block @click="addTransaction">Tambah transaksi</AppButton>

      <section class="space-y-2">
        <h2 class="text-sm font-semibold text-slate-700 dark:text-slate-200">Riwayat transaksi</h2>
        <p v-if="history.length === 0" class="text-sm text-slate-500 dark:text-slate-400">Belum ada transaksi dengan kontak ini.</p>
        <ul v-else class="space-y-2">
          <li v-for="t in history" :key="t.id">
            <TransactionListItem :transaction="t" :contact-name="contact.name" @select="openTransaction" />
          </li>
        </ul>
      </section>
    </div>
  </ListState>
</template>
