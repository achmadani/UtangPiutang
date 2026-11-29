<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import ContactListItem from '../../components/contact/ContactListItem.vue'
import ListState from '../../components/shared/ListState.vue'
import FabButton from '../../components/ui/FabButton.vue'
import { useContactsStore } from '../../stores/contacts'
import { useTransactionsStore } from '../../stores/transactions'
import { contactBalances } from '../../utils/calc'
import { normalizeSearch } from '../../utils/filter'

const router = useRouter()
const contacts = useContactsStore()
const transactions = useTransactionsStore()

const search = ref('')
const balances = computed(() => contactBalances(transactions.items))

const filtered = computed(() => {
  const q = normalizeSearch(search.value)
  if (!q) return contacts.items
  return contacts.items.filter((c) => normalizeSearch(c.name).includes(q))
})

const emptyTitle = computed(() => (search.value.trim() ? 'Kontak tidak ditemukan' : 'Belum ada kontak'))
const emptyDescription = computed(() =>
  search.value.trim() ? 'Coba kata kunci lain.' : 'Tambahkan kontak untuk mulai mencatat utang piutang.',
)

function open(id: string): void {
  void router.push({ name: 'contact-detail', params: { id } })
}
function add(): void {
  void router.push({ name: 'contact-new' })
}
</script>

<template>
  <div class="space-y-3 p-4">
    <input
      v-model="search"
      type="search"
      inputmode="search"
      placeholder="Cari nama kontak"
      aria-label="Cari nama kontak"
      class="block min-h-11 w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-base placeholder:text-slate-400 dark:placeholder:text-slate-500 dark:text-slate-100 focus:outline focus:outline-2 focus:outline-teal-600"
    />
    <ListState
      :status="contacts.status"
      :error="contacts.error"
      :empty="filtered.length === 0"
      :empty-title="emptyTitle"
      :empty-description="emptyDescription"
      @retry="contacts.retry()"
    >
      <ul class="space-y-2">
        <li v-for="c in filtered" :key="c.id">
          <ContactListItem
            :contact="c"
            :balance="balances.get(c.id)?.saldoBersih ?? 0"
            :transaction-count="balances.get(c.id)?.transactionCount ?? 0"
            @select="open"
          />
        </li>
      </ul>
    </ListState>
    <FabButton label="Tambah kontak" @click="add" />
  </div>
</template>
