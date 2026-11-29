<script setup lang="ts">
import type { PaymentField } from '../../types'
import AmountInput from '../ui/AmountInput.vue'
import AppButton from '../ui/AppButton.vue'
import AppInput from '../ui/AppInput.vue'
import DateInput from '../ui/DateInput.vue'

defineProps<{
  amount: number | null
  date: string
  note: string
  errors: Partial<Record<PaymentField, string>>
  /** Sisa yang bisa dibayar; 0 = form dinonaktifkan. */
  remaining: number
  /** Tanggal transaksi (batas minimum tanggal bayar). */
  minDate?: string
}>()
const emit = defineEmits<{
  'update:amount': [value: number | null]
  'update:date': [value: string]
  'update:note': [value: string]
  submit: []
  payInFull: []
}>()
</script>

<template>
  <form class="space-y-3 rounded-xl bg-white dark:bg-slate-900 p-4 shadow ring-1 ring-slate-200 dark:ring-slate-700" novalidate @submit.prevent="emit('submit')">
    <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">Tambah pembayaran</h2>
    <AmountInput
      :model-value="amount"
      label="Nominal"
      required
      :disabled="remaining <= 0"
      :error="errors.amount"
      @update:model-value="emit('update:amount', $event)"
    />
    <DateInput
      :model-value="date"
      label="Tanggal bayar"
      :min="minDate || undefined"
      required
      :error="errors.date"
      @update:model-value="emit('update:date', $event)"
    />
    <AppInput
      :model-value="note"
      label="Catatan"
      :maxlength="500"
      :error="errors.note"
      @update:model-value="emit('update:note', $event)"
    />
    <div class="grid grid-cols-2 gap-2">
      <AppButton variant="secondary" :disabled="remaining <= 0" @click="emit('payInFull')">Lunasi</AppButton>
      <AppButton type="submit" :disabled="remaining <= 0">Simpan</AppButton>
    </div>
  </form>
</template>
