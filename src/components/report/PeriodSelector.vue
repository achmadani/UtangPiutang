<script setup lang="ts">
import type { ReportPeriod } from '../../types'

defineProps<{ modelValue: ReportPeriod }>()
const emit = defineEmits<{ 'update:modelValue': [value: ReportPeriod] }>()

const options: { value: ReportPeriod; label: string }[] = [
  { value: 'semua', label: 'Semua' },
  { value: 'tahun-ini', label: 'Tahun ini' },
  { value: '12-bulan', label: '12 bulan terakhir' },
]
</script>

<template>
  <div role="radiogroup" aria-label="Periode laporan" class="flex gap-1 rounded-lg bg-slate-200 p-1 dark:bg-slate-800">
    <button
      v-for="o in options"
      :key="o.value"
      type="button"
      role="radio"
      :aria-checked="modelValue === o.value"
      class="min-h-10 flex-1 rounded-md px-2 text-sm"
      :class="modelValue === o.value ? 'bg-white font-semibold text-teal-700 shadow-sm dark:bg-slate-700 dark:text-teal-300 dark:shadow-none' : 'text-slate-600 dark:text-slate-400'"
      @click="emit('update:modelValue', o.value)"
    >
      {{ o.label }}
    </button>
  </div>
</template>
