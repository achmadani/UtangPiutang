<script setup lang="ts">
import { computed } from 'vue'

export interface DonutSlice {
  key: string
  value: number
  color: string
}

const props = defineProps<{
  slices: DonutSlice[]
  centerLabel: string
  centerCaption?: string
  description: string
}>()

const R = 40
const C = 2 * Math.PI * R

const arcs = computed(() => {
  const total = props.slices.reduce((s, x) => s + x.value, 0)
  let acc = 0
  return props.slices
    .filter((s) => s.value > 0)
    .map((s) => {
      const len = total > 0 ? (s.value / total) * C : 0
      const arc = { key: s.key, color: s.color, dash: `${len} ${C - len}`, offset: -acc }
      acc += len
      return arc
    })
})
</script>

<template>
  <svg viewBox="0 0 100 100" class="mx-auto block w-44 max-w-full" role="img" :aria-label="description">
    <circle cx="50" cy="50" :r="R" fill="none" class="stroke-slate-200 dark:stroke-slate-700" stroke-width="16" />
    <g transform="rotate(-90 50 50)">
      <circle
        v-for="a in arcs"
        :key="a.key"
        cx="50"
        cy="50"
        :r="R"
        fill="none"
        :stroke="a.color"
        stroke-width="16"
        :stroke-dasharray="a.dash"
        :stroke-dashoffset="a.offset"
      />
    </g>
    <text x="50" y="49" text-anchor="middle" font-size="9" font-weight="700" class="fill-slate-900 dark:fill-slate-100">{{ centerLabel }}</text>
    <text v-if="centerCaption" x="50" y="60" text-anchor="middle" font-size="6" class="fill-slate-500 dark:fill-slate-400">{{ centerCaption }}</text>
  </svg>
</template>
