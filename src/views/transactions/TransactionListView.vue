<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import ActiveFilterChips from '../../components/filter/ActiveFilterChips.vue'
import FilterBar from '../../components/filter/FilterBar.vue'
import ResultSummary from '../../components/filter/ResultSummary.vue'
import ListState from '../../components/shared/ListState.vue'
import TransactionListItem from '../../components/shared/TransactionListItem.vue'
import AppButton from '../../components/ui/AppButton.vue'
import FabButton from '../../components/ui/FabButton.vue'
import { useTransactionFilter } from '../../composables/useTransactionFilter'
import { useContactsStore } from '../../stores/contacts'
import { useTransactionsStore } from '../../stores/transactions'
import { remaining } from '../../utils/calc'
import { filterTransactions } from '../../utils/filter'

const router = useRouter()
const txStore = useTransactionsStore()
const contactsStore = useContactsStore()
const { filter, searchText, activeCount, update, reset } = useTransactionFilter()

const results = computed(() => filterTransactions(txStore.items, contactsStore.byId, filter.value))
const totalRemaining = computed(() => results.value.reduce((s, t) => s + remaining(t.amount, t.paidAmount), 0))
const hasAny = computed(() => txStore.items.length > 0)
const noMatch = computed(() => hasAny.value && results.value.length === 0)
const contactName = computed(() =>
  filter.value.contactId ? contactsStore.byId.get(filter.value.contactId)?.name : undefined,
)

function openDetail(id: string): void {
  void router.push({ name: 'transaction-detail', params: { id } })
}
function addTransaction(): void {
  void router.push({ name: 'transaction-new' })
}
</script>

<template>
  <div class="space-y-3 p-4 pb-28">
    <FilterBar
      :filter="filter"
      :search-text="searchText"
      :active-count="activeCount"
      @update:search-text="searchText = $event"
      @change="update"
    />
    <ActiveFilterChips :filter="filter" :contact-name="contactName" @remove="update" @reset="reset" />

    <ListState
      :status="txStore.status"
      :error="txStore.error"
      :empty="!hasAny"
      empty-title="Belum ada transaksi"
      empty-description="Catat utang atau piutang pertama Anda."
      @retry="txStore.retry()"
    >
      <template #empty>
        <AppButton @click="addTransaction">Tambah transaksi</AppButton>
      </template>

      <ResultSummary :count="results.length" :total-remaining="totalRemaining" />

      <div v-if="noMatch" class="py-10 text-center" data-testid="no-match">
        <h2 class="text-base font-semibold text-slate-800 dark:text-slate-100">Tidak ada transaksi yang cocok</h2>
        <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">Coba ubah kata kunci atau filter.</p>
        <AppButton class="mt-3" variant="secondary" @click="reset">Reset filter</AppButton>
      </div>
      <ul v-else class="space-y-2">
        <li v-for="tx in results" :key="tx.id">
          <TransactionListItem
            :transaction="tx"
            :contact-name="contactsStore.byId.get(tx.contactId)?.name"
            @select="openDetail"
          />
        </li>
      </ul>
    </ListState>

    <FabButton label="Tambah transaksi" @click="addTransaction" />
  </div>
</template>
