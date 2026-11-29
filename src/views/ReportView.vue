<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BarChart from '../components/report/BarChart.vue'
import ChartLegend from '../components/report/ChartLegend.vue'
import PeriodSelector from '../components/report/PeriodSelector.vue'
import ReportCard from '../components/report/ReportCard.vue'
import TopContactsCard from '../components/report/TopContactsCard.vue'
import ListState from '../components/shared/ListState.vue'
import TypeBadge from '../components/shared/TypeBadge.vue'
import { useContactsStore } from '../stores/contacts'
import { useTransactionsStore } from '../stores/transactions'
import type { ReportPeriod } from '../types'
import { formatTanggal, todayString } from '../utils/date'
import { formatRupiah } from '../utils/format'
import {
  isReportPeriod,
  monthlyFlow,
  monthsForPeriod,
  overdueRanking,
  periodFilter,
  reportSummary,
  topByContact,
} from '../utils/report'

const COLOR_PIUTANG = '#0f766e'
const COLOR_UTANG = '#dc2626'

const route = useRoute()
const router = useRouter()
const txStore = useTransactionsStore()
const contactsStore = useContactsStore()

const periode = computed<ReportPeriod>(() => {
  const q = Array.isArray(route.query.periode) ? route.query.periode[0] : route.query.periode
  return isReportPeriod(q) ? q : 'semua'
})
function setPeriode(value: ReportPeriod): void {
  const query = { ...route.query }
  if (value === 'semua') delete query.periode
  else query.periode = value
  void router.replace({ query })
}

const status = computed(() => {
  if (txStore.status === 'error' || contactsStore.status === 'error') return 'error'
  if (txStore.status === 'ready' && contactsStore.status === 'ready') return 'ready'
  return 'loading'
})
const error = computed(() => txStore.error ?? contactsStore.error)
function retry(): void {
  if (txStore.status === 'error') txStore.retry()
  if (contactsStore.status === 'error') contactsStore.retry()
}

const today = computed(() => todayString())
const filtered = computed(() => periodFilter(txStore.items, periode.value, today.value))
const byId = computed(() => contactsStore.byId)

const summary = computed(() => reportSummary(filtered.value))
const piutang = computed(() => topByContact(filtered.value, byId.value, 'piutang'))
const utang = computed(() => topByContact(filtered.value, byId.value, 'utang'))
const flow = computed(() => monthlyFlow(filtered.value, monthsForPeriod(periode.value, today.value), today.value))
const flowHasData = computed(() => flow.value.some((p) => p.utang > 0 || p.piutang > 0))
const overdue = computed(() => overdueRanking(filtered.value, byId.value, today.value, 10))

const flowAria = computed(
  () =>
    `Arus per bulan. Piutang baru ${formatRupiah(flow.value.reduce((s, p) => s + p.piutang, 0))}, ` +
    `utang baru ${formatRupiah(flow.value.reduce((s, p) => s + p.utang, 0))} dalam ${flow.value.length} bulan terakhir.`,
)
const flowGroups = computed(() => flow.value.map((p) => ({ key: p.key, label: p.label, a: p.piutang, b: p.utang })))

function openContact(id: string): void {
  void router.push({ name: 'contact-detail', params: { id } })
}

const stats = computed(() => [
  { label: 'Total transaksi', value: String(summary.value.transactionCount) },
  { label: 'Sudah lunas', value: String(summary.value.paidCount) },
  { label: 'Rata-rata nominal', value: formatRupiah(summary.value.averageAmount) },
  { label: 'Kontak aktif', value: String(summary.value.activeContactCount) },
])
</script>

<template>
  <div class="space-y-4 p-4">
    <PeriodSelector :model-value="periode" @update:model-value="setPeriode" />

    <ListState
      :status="status"
      :error="error"
      :empty="txStore.items.length === 0"
      empty-title="Belum ada data laporan"
      empty-description="Catat utang atau piutang terlebih dulu, laporan akan muncul di sini."
      @retry="retry"
    >
      <section aria-label="Ringkasan" class="grid grid-cols-2 gap-2">
        <div v-for="s in stats" :key="s.label" class="rounded-xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
          <p class="text-xs text-slate-500 dark:text-slate-400">{{ s.label }}</p>
          <p class="mt-0.5 truncate text-lg font-semibold tabular-nums text-slate-800 dark:text-slate-100">{{ s.value }}</p>
        </div>
      </section>

      <TopContactsCard
        title="Piutang terbesar"
        subtitle="Sisa piutang aktif per kontak"
        empty-text="Tidak ada piutang aktif pada periode ini."
        :data="piutang"
        @select="openContact"
      />
      <TopContactsCard
        title="Utang terbesar"
        subtitle="Anda berutang ke"
        empty-text="Tidak ada utang aktif pada periode ini."
        :data="utang"
        @select="openContact"
      />

      <ReportCard
        title="Arus per bulan"
        subtitle="Utang dan piutang baru berdasarkan tanggal transaksi"
        :empty="!flowHasData"
        empty-text="Belum ada transaksi pada periode ini."
      >
        <BarChart :groups="flowGroups" :color-a="COLOR_PIUTANG" :color-b="COLOR_UTANG" :description="flowAria" />
        <ChartLegend
          class="mt-2"
          :items="[
            { key: 'piutang', label: 'Piutang baru', color: COLOR_PIUTANG },
            { key: 'utang', label: 'Utang baru', color: COLOR_UTANG },
          ]"
        />
      </ReportCard>

      <ReportCard
        title="Lewat jatuh tempo"
        subtitle="Sisa yang belum lunas dan sudah lewat tanggal jatuh tempo"
        :empty="overdue.length === 0"
        empty-text="Tidak ada tunggakan lewat jatuh tempo."
      >
        <ol class="divide-y divide-slate-100 dark:divide-slate-800">
          <li v-for="(o, i) in overdue" :key="`${o.type}-${o.contactId}`">
            <button
              type="button"
              class="flex min-h-11 w-full items-center gap-2 py-2 text-left text-sm"
              @click="openContact(o.contactId)"
            >
              <span class="w-5 shrink-0 text-slate-400 dark:text-slate-500">{{ i + 1 }}.</span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-slate-800 dark:text-slate-100">{{ o.name }}</span>
                <span class="block text-xs text-slate-500 dark:text-slate-400">
                  {{ o.count }} transaksi, sejak {{ formatTanggal(o.oldestDueDate) }}
                </span>
              </span>
              <TypeBadge :type="o.type" />
              <span class="shrink-0 font-medium tabular-nums" :class="o.type === 'utang' ? 'text-red-700 dark:text-red-400' : 'text-teal-700 dark:text-teal-400'">
                {{ formatRupiah(o.total) }}
              </span>
            </button>
          </li>
        </ol>
      </ReportCard>
    </ListState>
  </div>
</template>
