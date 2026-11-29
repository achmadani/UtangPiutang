<script setup lang="ts">
import type { TransactionStatus } from '../../types'
import { STATUS_LABEL } from '../../utils/labels'

defineProps<{ status: TransactionStatus }>()

const classes: Record<TransactionStatus, string> = {
  belum_lunas: 'bg-amber-100 text-amber-800',
  lunas_sebagian: 'bg-sky-100 text-sky-800',
  lunas: 'bg-emerald-100 text-emerald-800',
}
</script>

<template>
  <span class="inline-block rounded-full px-2 py-0.5 text-xs font-medium" :class="classes[status]">
    {{ STATUS_LABEL[status] }}
  </span>
</template>
