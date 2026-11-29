<script setup lang="ts">
import type { TransactionType } from '../../types'
import { TYPE_LABEL } from '../../utils/labels'

defineProps<{ type: TransactionType }>()
</script>

<template>
  <span
    class="inline-block rounded-full px-2 py-0.5 text-xs font-medium"
    :class="type === 'utang' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400' : 'bg-teal-100 text-teal-800 dark:bg-teal-900/40 dark:text-teal-400'"
  >
    {{ TYPE_LABEL[type] }}
  </span>
</template>
