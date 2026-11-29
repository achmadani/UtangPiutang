<script setup lang="ts">
import { computed } from 'vue'
import type { TopContactsResult } from '../../types'
import { formatRupiah } from '../../utils/format'
import { formatCompactRupiah } from '../../utils/report'
import ChartLegend, { type LegendItem } from './ChartLegend.vue'
import DonutChart from './DonutChart.vue'
import ReportCard from './ReportCard.vue'

/** 5 warna kontras (Okabe-Ito) + abu-abu untuk "Lainnya". */
const PALETTE = ['#0072B2', '#E69F00', '#009E73', '#CC79A7', '#56B4E9']
const OTHER_COLOR = '#64748b'

const props = defineProps<{
  title: string
  subtitle: string
  emptyText: string
  data: TopContactsResult
}>()
const emit = defineEmits<{ select: [contactId: string] }>()

const rows = computed<LegendItem[]>(() => {
  const list: LegendItem[] = props.data.items.map((it, i) => ({
    key: it.contactId ?? `i${i}`,
    label: it.name,
    color: PALETTE[i % PALETTE.length],
    value: it.value,
    percent: it.percent,
    selectable: it.contactId != null,
  }))
  if (props.data.other) {
    list.push({
      key: '__other',
      label: props.data.other.name,
      color: OTHER_COLOR,
      value: props.data.other.value,
      percent: props.data.other.percent,
    })
  }
  return list
})

const ariaLabel = computed(
  () =>
    `${props.title}. Total ${formatRupiah(props.data.total)}. ` +
    rows.value.map((r) => `${r.label} ${r.percent}%`).join(', '),
)
</script>

<template>
  <ReportCard :title="title" :subtitle="subtitle" :empty="data.total === 0" :empty-text="emptyText">
    <DonutChart
      :slices="rows.map((r) => ({ key: r.key, value: r.value ?? 0, color: r.color }))"
      :center-label="formatCompactRupiah(data.total)"
      center-caption="Total"
      :description="ariaLabel"
    />
    <ChartLegend class="mt-3" :items="rows" @select="emit('select', $event)" />
  </ReportCard>
</template>
