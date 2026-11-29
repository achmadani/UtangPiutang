<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import DueList from '../components/dashboard/DueList.vue'
import SummaryCards from '../components/dashboard/SummaryCards.vue'
import ListState from '../components/shared/ListState.vue'
import AppButton from '../components/ui/AppButton.vue'
import FabButton from '../components/ui/FabButton.vue'
import { useContactsStore } from '../stores/contacts'
import { useSettingsStore } from '../stores/settings'
import { useTransactionsStore } from '../stores/transactions'
import { dashboardSummary, dueItems } from '../utils/calc'
import { todayString } from '../utils/date'

const router = useRouter()
const txStore = useTransactionsStore()
const contactsStore = useContactsStore()
const settingsStore = useSettingsStore()

const summary = computed(() => dashboardSummary(txStore.items))
const due = computed(() => dueItems(txStore.items, todayString(), settingsStore.settings.dueSoonDays))
const isNewUser = computed(() => txStore.status === 'ready' && txStore.items.length === 0)

function openDetail(id: string): void {
  void router.push({ name: 'transaction-detail', params: { id } })
}
function addTransaction(): void {
  void router.push({ name: 'transaction-new' })
}
</script>

<template>
  <div class="space-y-5 p-4 pb-28">
    <ListState
      :status="txStore.status"
      :error="txStore.error"
      :empty="isNewUser"
      empty-title="Selamat datang!"
      empty-description="Mulai dengan menambah kontak, lalu catat utang atau piutang pertama Anda."
      @retry="txStore.retry()"
    >
      <template #empty>
        <div class="flex flex-col gap-2">
          <AppButton @click="router.push({ name: 'contact-new' })">Tambah kontak</AppButton>
          <AppButton variant="secondary" @click="addTransaction">Tambah transaksi</AppButton>
        </div>
      </template>

      <SummaryCards :summary="summary" />

      <router-link
        :to="{ name: 'report' }"
        class="block rounded-xl bg-white p-3 text-center text-sm font-medium text-teal-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-teal-400 dark:ring-slate-700"
      >
        Lihat laporan
      </router-link>

      <section class="space-y-2" aria-label="Jatuh tempo">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-semibold text-slate-800 dark:text-slate-100">Jatuh tempo</h2>
          <router-link :to="{ name: 'transactions' }" class="text-sm font-medium text-teal-700 dark:text-teal-400">Lihat semua</router-link>
        </div>
        <DueList v-if="due.length" :items="due" :contacts-by-id="contactsStore.byId" @select="openDetail" />
        <p v-else class="rounded-xl bg-white p-4 text-center text-sm text-slate-500 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:ring-slate-700">
          Tidak ada yang jatuh tempo dalam {{ settingsStore.settings.dueSoonDays }} hari ke depan.
        </p>
      </section>
    </ListState>

    <FabButton v-if="!isNewUser" label="Tambah transaksi" @click="addTransaction" />
  </div>
</template>
