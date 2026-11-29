<script setup lang="ts">
import { formatRupiah } from '../../utils/format'

withDefaults(
  defineProps<{ amount: number; tone?: 'utang' | 'piutang' | 'neutral' }>(),
  { tone: 'neutral' },
)
</script>

<template>
  <span
    class="tabular-nums"
    :class="{
      'text-red-600': tone === 'utang',
      'text-emerald-700': tone === 'piutang',
    }"
    >{{ formatRupiah(amount) }}</span
  >
</template>
