<script setup lang="ts">
import { computed } from 'vue'
import type { TransactionFilter } from '../../types'
import { formatTanggal } from '../../utils/date'

const props = defineProps<{ filter: TransactionFilter; contactName?: string }>()
const emit = defineEmits<{ remove: [patch: Partial<TransactionFilter>]; reset: [] }>()

const STATUS_TEXT: Record<string, string> = {
  aktif: 'Belum lunas (aktif)',
  belum_lunas: 'Belum lunas',
  lunas_sebagian: 'Lunas sebagian',
  lunas: 'Lunas',
}

interface Chip { key: string; text: string; patch: Partial<TransactionFilter> }

const chips = computed<Chip[]>(() => {
  const f = props.filter
  const out: Chip[] = []
  if (f.query.trim()) out.push({ key: 'q', text: `"${f.query.trim()}"`, patch: { query: '' } })
  if (f.type !== 'semua') out.push({ key: 'type', text: f.type === 'utang' ? 'Utang' : 'Piutang', patch: { type: 'semua' } })
  if (f.status !== 'semua') out.push({ key: 'status', text: STATUS_TEXT[f.status] ?? f.status, patch: { status: 'semua' } })
  if (f.dateFrom) out.push({ key: 'from', text: `Dari ${formatTanggal(f.dateFrom)}`, patch: { dateFrom: null } })
  if (f.dateTo) out.push({ key: 'to', text: `Sampai ${formatTanggal(f.dateTo)}`, patch: { dateTo: null } })
  if (f.contactId) out.push({ key: 'contact', text: props.contactName ?? 'Kontak', patch: { contactId: null } })
  return out
})
</script>

<template>
  <div v-if="chips.length" class="flex flex-wrap items-center gap-1.5" data-testid="chips">
    <span
      v-for="c in chips"
      :key="c.key"
      class="inline-flex items-center gap-1 rounded-full bg-teal-50 py-1 pl-2.5 pr-1 text-xs text-teal-800 ring-1 ring-teal-200 dark:bg-teal-900/40 dark:text-teal-200 dark:ring-teal-800"
    >
      {{ c.text }}
      <button
        type="button"
        class="flex size-5 items-center justify-center rounded-full hover:bg-teal-100 dark:hover:bg-teal-800"
        :aria-label="`Hapus filter ${c.text}`"
        @click="emit('remove', c.patch)"
      >
        ×
      </button>
    </span>
    <button type="button" class="px-2 text-xs font-medium text-teal-700 underline dark:text-teal-400" @click="emit('reset')">Reset</button>
  </div>
</template>
