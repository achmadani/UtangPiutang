<script setup lang="ts">
import PendingDot from '../shared/PendingDot.vue'
import type { Contact } from '../../types'
import ContactBalanceText from './ContactBalanceText.vue'

defineProps<{ contact: Contact; balance: number; transactionCount: number }>()
const emit = defineEmits<{ select: [id: string] }>()
</script>

<template>
  <button
    type="button"
    class="flex w-full items-center justify-between gap-3 rounded-xl bg-white dark:bg-slate-900 p-3 text-left shadow ring-1 ring-slate-200 dark:ring-slate-700 active:bg-slate-50 dark:active:bg-slate-800"
    @click="emit('select', contact.id)"
  >
    <div class="min-w-0">
      <p class="flex items-center gap-1.5 font-medium text-slate-900 dark:text-slate-100">
        <span class="truncate">{{ contact.name }}</span>
        <PendingDot v-if="contact.pending" />
      </p>
      <p v-if="contact.phone" class="truncate text-xs text-slate-500 dark:text-slate-400">{{ contact.phone }}</p>
    </div>
    <p class="shrink-0 text-right text-sm font-medium">
      <ContactBalanceText :balance="balance" :transaction-count="transactionCount" />
    </p>
  </button>
</template>
