<script setup lang="ts">
import { computed } from 'vue'
import type { Transaction } from '../../types'
import { deriveStatus, isActive, overpaid, remaining } from '../../utils/calc'
import { formatTanggal, todayString } from '../../utils/date'
import MoneyText from '../shared/MoneyText.vue'
import PendingDot from '../shared/PendingDot.vue'
import StatusBadge from '../shared/StatusBadge.vue'
import TypeBadge from '../shared/TypeBadge.vue'

const props = defineProps<{ transaction: Transaction; contactName?: string }>()

const status = computed(() => deriveStatus(props.transaction.amount, props.transaction.paidAmount))
const sisa = computed(() => remaining(props.transaction.amount, props.transaction.paidAmount))
const kelebihan = computed(() => overpaid(props.transaction.amount, props.transaction.paidAmount))
const overdue = computed(
  () => !!props.transaction.dueDate && isActive(props.transaction) && props.transaction.dueDate < todayString(),
)
</script>

<template>
  <section class="space-y-3 rounded-xl bg-white dark:bg-slate-900 p-4 shadow ring-1 ring-slate-200 dark:ring-slate-700">
    <div class="flex items-start justify-between gap-2">
      <p class="flex min-w-0 items-center gap-1.5 text-lg font-semibold text-slate-900 dark:text-slate-100">
        <span class="truncate">{{ contactName ?? '(kontak terhapus)' }}</span>
        <PendingDot v-if="transaction.pending" />
      </p>
      <div class="flex shrink-0 flex-wrap justify-end gap-1.5">
        <TypeBadge :type="transaction.type" />
        <StatusBadge :status="status" />
      </div>
    </div>
    <p class="text-xs text-slate-500 dark:text-slate-400">
      {{ transaction.type === 'utang' ? 'Saya berutang ke kontak ini' : 'Kontak ini berutang ke saya' }}
    </p>

    <dl class="grid grid-cols-3 gap-2 text-center">
      <div>
        <dt class="text-xs text-slate-500 dark:text-slate-400">Nominal</dt>
        <dd class="font-semibold"><MoneyText :amount="transaction.amount" /></dd>
      </div>
      <div>
        <dt class="text-xs text-slate-500 dark:text-slate-400">Terbayar</dt>
        <dd class="font-semibold"><MoneyText :amount="transaction.paidAmount" /></dd>
      </div>
      <div>
        <dt class="text-xs text-slate-500 dark:text-slate-400">Sisa</dt>
        <dd v-if="kelebihan > 0" class="font-semibold text-amber-700 dark:text-amber-400">
          Kelebihan bayar <MoneyText :amount="kelebihan" />
        </dd>
        <dd v-else class="font-semibold"><MoneyText :amount="sisa" :tone="transaction.type" /></dd>
      </div>
    </dl>

    <dl class="space-y-1 border-t border-slate-100 dark:border-slate-700 pt-3 text-sm">
      <div class="flex justify-between gap-3">
        <dt class="text-slate-500 dark:text-slate-400">Tanggal</dt>
        <dd class="text-slate-900 dark:text-slate-100">{{ formatTanggal(transaction.date) }}</dd>
      </div>
      <div class="flex justify-between gap-3">
        <dt class="text-slate-500 dark:text-slate-400">Jatuh tempo</dt>
        <dd :class="overdue ? 'font-semibold text-red-600 dark:text-red-400' : 'text-slate-900 dark:text-slate-100'">
          <template v-if="transaction.dueDate">
            {{ formatTanggal(transaction.dueDate) }}
            <span v-if="overdue">(lewat jatuh tempo)</span>
          </template>
          <template v-else>-</template>
        </dd>
      </div>
      <div v-if="transaction.note" class="flex justify-between gap-3">
        <dt class="text-slate-500 dark:text-slate-400">Keterangan</dt>
        <dd class="text-right whitespace-pre-line text-slate-900 dark:text-slate-100">{{ transaction.note }}</dd>
      </div>
    </dl>
  </section>
</template>
