<script setup lang="ts">
import { computed } from 'vue'
import type { DashboardSummary } from '../../types'
import MoneyText from '../shared/MoneyText.vue'

const props = defineProps<{ summary: DashboardSummary }>()

const saldo = computed(() => props.summary.saldoBersih)
const posisi = computed(() => {
  if (saldo.value > 0) return 'Posisi Anda: lebih banyak piutang'
  if (saldo.value < 0) return 'Posisi Anda: lebih banyak utang'
  return 'Posisi Anda: seimbang'
})
</script>

<template>
  <section class="space-y-3" aria-label="Ringkasan">
    <div
      class="rounded-2xl p-4 text-white shadow"
      :class="saldo < 0 ? 'bg-red-600 dark:bg-red-800' : 'bg-emerald-700 dark:bg-emerald-800'"
      data-testid="saldo-card"
    >
      <p class="text-sm opacity-90">{{ posisi }}</p>
      <p class="mt-1 text-2xl font-bold tabular-nums">
        <MoneyText :amount="Math.abs(saldo)" class="!text-white" />
      </p>
      <p class="mt-1 text-xs opacity-90">
        Saldo bersih = total piutang − total utang
        <template v-if="saldo < 0"> (Anda masih harus membayar)</template>
        <template v-else-if="saldo > 0"> (kontak masih berutang ke Anda)</template>
      </p>
    </div>
    <div class="grid grid-cols-2 gap-3">
      <div class="rounded-xl bg-white p-3 shadow ring-1 ring-slate-200 dark:bg-slate-900 dark:shadow-none dark:ring-slate-700" data-testid="utang-card">
        <p class="text-xs text-slate-500 dark:text-slate-400">Total Utang</p>
        <p class="font-semibold"><MoneyText :amount="summary.totalUtang" tone="utang" /></p>
        <p class="text-xs text-slate-500 dark:text-slate-400">{{ summary.activeUtangCount }} transaksi aktif</p>
      </div>
      <div class="rounded-xl bg-white p-3 shadow ring-1 ring-slate-200 dark:bg-slate-900 dark:shadow-none dark:ring-slate-700" data-testid="piutang-card">
        <p class="text-xs text-slate-500 dark:text-slate-400">Total Piutang</p>
        <p class="font-semibold"><MoneyText :amount="summary.totalPiutang" tone="piutang" /></p>
        <p class="text-xs text-slate-500 dark:text-slate-400">{{ summary.activePiutangCount }} transaksi aktif</p>
      </div>
    </div>
  </section>
</template>
