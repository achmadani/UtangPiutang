<script setup lang="ts">
import type { Payment } from '../../types'
import { formatTanggal } from '../../utils/date'
import MoneyText from '../shared/MoneyText.vue'
import PendingDot from '../shared/PendingDot.vue'

defineProps<{ payments: readonly Payment[] }>()
const emit = defineEmits<{ remove: [payment: Payment] }>()
</script>

<template>
  <p v-if="payments.length === 0" class="py-4 text-center text-sm text-slate-500">Belum ada pembayaran.</p>
  <ul v-else class="divide-y divide-slate-100 rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
    <li v-for="p in payments" :key="p.id" class="flex items-center justify-between gap-3 p-3">
      <div class="min-w-0">
        <p class="flex items-center gap-1.5 font-semibold text-slate-900">
          <MoneyText :amount="p.amount" />
          <PendingDot v-if="p.pending" />
        </p>
        <p class="text-xs text-slate-500">{{ formatTanggal(p.date) }}</p>
        <p v-if="p.note" class="truncate text-xs text-slate-600">{{ p.note }}</p>
      </div>
      <button
        type="button"
        class="min-h-11 shrink-0 rounded-lg px-3 text-sm font-medium text-red-600 hover:bg-red-50"
        :aria-label="`Hapus pembayaran ${formatTanggal(p.date)}`"
        @click="emit('remove', p)"
      >
        Hapus
      </button>
    </li>
  </ul>
</template>
