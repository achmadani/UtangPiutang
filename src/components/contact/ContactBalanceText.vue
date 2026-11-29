<script setup lang="ts">
import { computed } from 'vue'
import { formatRupiah } from '../../utils/format'

const props = defineProps<{
  /** piutang - utang (DashboardSummary.saldoBersih). */
  balance: number
  /** Jumlah transaksi kontak; 0 -> "Belum ada transaksi". */
  transactionCount: number
}>()

const view = computed(() => {
  if (props.transactionCount === 0) return { text: 'Belum ada transaksi', cls: 'text-slate-500 dark:text-slate-400' }
  if (props.balance < 0)
    return { text: `Anda berutang ${formatRupiah(-props.balance)}`, cls: 'text-red-600 dark:text-red-400' }
  if (props.balance > 0)
    return { text: `Berutang ke Anda ${formatRupiah(props.balance)}`, cls: 'text-emerald-700 dark:text-emerald-400' }
  return { text: 'Lunas', cls: 'text-slate-500 dark:text-slate-400' }
})
</script>

<template>
  <span class="tabular-nums" :class="view.cls">{{ view.text }}</span>
</template>
