<script setup lang="ts">
import { computed } from 'vue'
import type { Transaction } from '../../types'
import { deriveStatus, overpaid, remaining } from '../../utils/calc'
import { formatTanggal } from '../../utils/date'
import MoneyText from './MoneyText.vue'
import PendingDot from './PendingDot.vue'
import StatusBadge from './StatusBadge.vue'
import TypeBadge from './TypeBadge.vue'

const props = defineProps<{
  transaction: Transaction
  /** undefined jika kontak sudah tidak ada. */
  contactName?: string
}>()
const emit = defineEmits<{ select: [id: string] }>()

const status = computed(() => deriveStatus(props.transaction.amount, props.transaction.paidAmount))
const sisa = computed(() => remaining(props.transaction.amount, props.transaction.paidAmount))
const kelebihan = computed(() => overpaid(props.transaction.amount, props.transaction.paidAmount))
</script>

<template>
  <button
    type="button"
    class="flex w-full items-start justify-between gap-3 rounded-xl bg-white p-3 text-left shadow ring-1 ring-slate-200 active:bg-slate-50 dark:bg-slate-900 dark:shadow-none dark:ring-slate-700 dark:active:bg-slate-800"
    @click="emit('select', transaction.id)"
  >
    <div class="min-w-0 space-y-1">
      <p class="flex items-center gap-1.5 truncate font-medium text-slate-900 dark:text-slate-100">
        <span class="truncate">{{ contactName ?? '(kontak terhapus)' }}</span>
        <PendingDot v-if="transaction.pending" />
      </p>
      <div class="flex flex-wrap items-center gap-1.5">
        <TypeBadge :type="transaction.type" />
        <StatusBadge :status="status" />
      </div>
      <p class="text-xs text-slate-500 dark:text-slate-400">
        {{ formatTanggal(transaction.date) }}
        <template v-if="transaction.dueDate"> · Jatuh tempo {{ formatTanggal(transaction.dueDate) }}</template>
      </p>
    </div>
    <div class="shrink-0 text-right">
      <p v-if="kelebihan > 0" class="text-sm font-semibold text-amber-700 dark:text-amber-400">
        Kelebihan bayar <MoneyText :amount="kelebihan" />
      </p>
      <p v-else class="font-semibold"><MoneyText :amount="sisa" :tone="transaction.type" /></p>
      <p v-if="status !== 'belum_lunas'" class="text-xs text-slate-500 dark:text-slate-400">
        dari <MoneyText :amount="transaction.amount" />
      </p>
    </div>
  </button>
</template>
