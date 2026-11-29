<script setup lang="ts">
import { formatRupiah } from '../../utils/format'

export interface LegendItem {
  key: string
  label: string
  color: string
  /** Nominal Rupiah; disembunyikan bila tidak diisi. */
  value?: number
  percent?: number
  /** Item bisa diketuk bila true. */
  selectable?: boolean
}

defineProps<{ items: LegendItem[] }>()
const emit = defineEmits<{ select: [key: string] }>()
</script>

<template>
  <ul class="divide-y divide-slate-100 dark:divide-slate-800">
    <li v-for="item in items" :key="item.key">
      <component
        :is="item.selectable ? 'button' : 'div'"
        :type="item.selectable ? 'button' : undefined"
        class="flex min-h-11 w-full items-center gap-2 py-2 text-left text-sm"
        @click="item.selectable && emit('select', item.key)"
      >
        <span class="size-3 shrink-0 rounded-sm" :style="{ backgroundColor: item.color }" aria-hidden="true"></span>
        <span class="min-w-0 flex-1 truncate text-slate-800 dark:text-slate-100">{{ item.label }}</span>
        <span v-if="item.value != null" class="shrink-0 tabular-nums text-slate-700 dark:text-slate-200">{{ formatRupiah(item.value) }}</span>
        <span v-if="item.percent != null" class="w-10 shrink-0 text-right tabular-nums text-slate-500 dark:text-slate-400">{{ item.percent }}%</span>
      </component>
    </li>
  </ul>
</template>
