<script setup lang="ts">
import { ref } from 'vue'
import type { TransactionFilter } from '../../types'
import { useBackHandler } from '../../composables/useBackHandler'
import AppInput from '../ui/AppInput.vue'
import DateInput from '../ui/DateInput.vue'
import SelectInput from '../ui/SelectInput.vue'

defineProps<{ filter: TransactionFilter; searchText: string; activeCount: number }>()
const emit = defineEmits<{
  'update:searchText': [value: string]
  change: [patch: Partial<TransactionFilter>]
}>()

const open = ref(false)
useBackHandler(open, () => {
  open.value = false
  return true
})

const typeOptions = [
  { value: 'semua', label: 'Semua jenis' },
  { value: 'utang', label: 'Utang' },
  { value: 'piutang', label: 'Piutang' },
]
const statusOptions = [
  { value: 'semua', label: 'Semua status' },
  { value: 'aktif', label: 'Belum lunas (aktif)' },
  { value: 'belum_lunas', label: 'Belum lunas' },
  { value: 'lunas_sebagian', label: 'Lunas sebagian' },
  { value: 'lunas', label: 'Lunas' },
]
const sortOptions = [
  { value: 'date_desc', label: 'Tanggal terbaru' },
  { value: 'date_asc', label: 'Tanggal terlama' },
  { value: 'due_asc', label: 'Jatuh tempo terdekat' },
  { value: 'amount_desc', label: 'Nominal terbesar' },
  { value: 'remaining_desc', label: 'Sisa terbesar' },
]
</script>

<template>
  <div class="space-y-3">
    <div class="flex items-end gap-2">
      <div class="flex-1">
        <AppInput
          :model-value="searchText"
          type="search"
          inputmode="search"
          placeholder="Cari nama kontak / keterangan"
          :maxlength="100"
          @update:model-value="emit('update:searchText', $event)"
        />
      </div>
      <button
        type="button"
        class="min-h-11 shrink-0 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
        :aria-expanded="open"
        @click="open = !open"
      >
        Filter<span v-if="activeCount" class="ml-1 rounded-full bg-teal-700 px-1.5 text-xs text-white">{{ activeCount }}</span>
      </button>
    </div>

    <div v-show="open" class="space-y-3 rounded-xl bg-white p-3 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
      <div class="grid grid-cols-2 gap-3">
        <SelectInput
          label="Jenis"
          :model-value="filter.type"
          :options="typeOptions"
          @update:model-value="emit('change', { type: $event as TransactionFilter['type'] })"
        />
        <SelectInput
          label="Status"
          :model-value="filter.status"
          :options="statusOptions"
          @update:model-value="emit('change', { status: $event as TransactionFilter['status'] })"
        />
      </div>
      <div class="grid grid-cols-2 gap-3">
        <DateInput
          label="Dari tanggal"
          :model-value="filter.dateFrom ?? ''"
          @update:model-value="emit('change', { dateFrom: $event || null })"
        />
        <DateInput
          label="Sampai tanggal"
          :model-value="filter.dateTo ?? ''"
          :error="filter.dateFrom && filter.dateTo && filter.dateFrom > filter.dateTo ? 'Harus setelah tanggal awal' : undefined"
          @update:model-value="emit('change', { dateTo: $event || null })"
        />
      </div>
      <SelectInput
        label="Urutkan"
        :model-value="filter.sort"
        :options="sortOptions"
        @update:model-value="emit('change', { sort: $event as TransactionFilter['sort'] })"
      />
    </div>
  </div>
</template>
