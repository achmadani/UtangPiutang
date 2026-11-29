<script setup lang="ts">
import type { TransactionType } from '../../types'

defineProps<{ modelValue: TransactionType; error?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: TransactionType] }>()

const options: { value: TransactionType; label: string; active: string }[] = [
  { value: 'piutang', label: 'Orang berutang ke saya', active: 'bg-teal-700 text-white' },
  { value: 'utang', label: 'Saya berutang', active: 'bg-red-600 text-white' },
]
</script>

<template>
  <div class="space-y-1">
    <span class="block text-sm font-medium text-slate-700 dark:text-slate-200">Jenis</span>
    <div class="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Jenis transaksi">
      <button
        v-for="o in options"
        :key="o.value"
        type="button"
        role="radio"
        :aria-checked="modelValue === o.value"
        class="min-h-11 rounded-lg px-3 py-2 text-sm font-semibold ring-1 ring-slate-300 dark:ring-slate-600"
        :class="modelValue === o.value ? o.active : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'"
        @click="emit('update:modelValue', o.value)"
      >
        {{ o.label }}
      </button>
    </div>
    <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
  </div>
</template>
