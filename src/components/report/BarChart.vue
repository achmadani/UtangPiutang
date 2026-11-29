<script setup lang="ts">
import { computed } from 'vue'
import { formatCompactRupiah, niceTicks } from '../../utils/report'

export interface BarGroup {
  key: string
  label: string
  a: number
  b: number
}

const props = defineProps<{
  groups: BarGroup[]
  colorA: string
  colorB: string
  description: string
}>()

const W = 360
const H = 200
const PAD = { left: 44, right: 6, top: 8, bottom: 22 }
const plotW = W - PAD.left - PAD.right
const plotH = H - PAD.top - PAD.bottom

const ticks = computed(() => {
  const max = Math.max(0, ...props.groups.map((g) => Math.max(g.a, g.b)))
  return niceTicks(max)
})
const yMax = computed(() => ticks.value[ticks.value.length - 1] || 1)
const y = (v: number): number => PAD.top + plotH - (v / yMax.value) * plotH

const bars = computed(() => {
  const n = Math.max(1, props.groups.length)
  const slot = plotW / n
  const bw = Math.min(14, (slot * 0.8) / 2)
  return props.groups.map((g, i) => {
    const cx = PAD.left + slot * i + slot / 2
    const hA = (g.a / yMax.value) * plotH
    const hB = (g.b / yMax.value) * plotH
    return {
      key: g.key,
      label: g.label,
      cx,
      xA: cx - bw,
      xB: cx,
      bw,
      yA: PAD.top + plotH - hA,
      yB: PAD.top + plotH - hB,
      hA,
      hB,
    }
  })
})
</script>

<template>
  <svg :viewBox="`0 0 ${W} ${H}`" class="block h-auto w-full" role="img" :aria-label="description">
    <g v-for="t in ticks" :key="t">
      <line :x1="PAD.left" :x2="W - PAD.right" :y1="y(t)" :y2="y(t)" class="stroke-slate-200 dark:stroke-slate-700" stroke-width="0.5" />
      <text :x="PAD.left - 4" :y="y(t) + 3" text-anchor="end" font-size="9" class="fill-slate-500 dark:fill-slate-400">{{ formatCompactRupiah(t) }}</text>
    </g>
    <g v-for="b in bars" :key="b.key">
      <rect v-if="b.hA > 0" :x="b.xA" :y="b.yA" :width="b.bw" :height="b.hA" :fill="colorA" />
      <rect v-if="b.hB > 0" :x="b.xB" :y="b.yB" :width="b.bw" :height="b.hB" :fill="colorB" />
      <text :x="b.cx" :y="H - 7" text-anchor="middle" font-size="9" class="fill-slate-600 dark:fill-slate-400">{{ b.label }}</text>
    </g>
  </svg>
</template>
