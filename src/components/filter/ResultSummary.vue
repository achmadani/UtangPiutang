<script setup lang="ts">
import MoneyText from '../shared/MoneyText.vue'

defineProps<{ count: number; totalRemaining: number }>()
</script>

<template>
  <p class="text-sm text-slate-600 dark:text-slate-400" data-testid="result-summary">
    {{ count }} transaksi · Total sisa <MoneyText :amount="totalRemaining" class="font-semibold" />
  </p>
</template>
