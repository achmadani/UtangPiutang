<script setup lang="ts">
import MoneyText from '../shared/MoneyText.vue'
import type { ContactBalance } from '../../types'
import ContactBalanceText from './ContactBalanceText.vue'

defineProps<{ balance: ContactBalance }>()
</script>

<template>
  <section class="space-y-2 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200" aria-label="Ringkasan saldo">
    <p class="text-lg font-semibold">
      <ContactBalanceText :balance="balance.saldoBersih" :transaction-count="balance.transactionCount" />
    </p>
    <dl class="grid grid-cols-2 gap-3 text-sm">
      <div>
        <dt class="text-slate-500">Sisa utang Anda</dt>
        <dd class="font-medium"><MoneyText :amount="balance.totalUtang" tone="utang" /></dd>
      </div>
      <div>
        <dt class="text-slate-500">Sisa piutang Anda</dt>
        <dd class="font-medium"><MoneyText :amount="balance.totalPiutang" tone="piutang" /></dd>
      </div>
    </dl>
  </section>
</template>
