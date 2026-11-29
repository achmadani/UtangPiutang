<script setup lang="ts">
import type { Contact, DueItem } from '../../types'
import TransactionListItem from '../shared/TransactionListItem.vue'

defineProps<{
  items: readonly DueItem[]
  contactsById: ReadonlyMap<string, Contact>
}>()
const emit = defineEmits<{ select: [id: string] }>()

function label(item: DueItem): string {
  const d = item.daysUntilDue
  if (d < 0) return `Lewat ${-d} hari`
  if (d === 0) return 'Jatuh tempo hari ini'
  return `${d} hari lagi`
}
</script>

<template>
  <ul class="space-y-2">
    <li v-for="item in items" :key="item.transaction.id" class="space-y-1">
      <p
        class="px-1 text-xs font-medium"
        :class="item.state === 'overdue' ? 'text-red-600' : item.state === 'today' ? 'text-amber-700' : 'text-slate-500'"
      >
        {{ label(item) }}
      </p>
      <div :class="item.state === 'overdue' ? 'rounded-xl ring-2 ring-red-300' : ''">
        <TransactionListItem
          :transaction="item.transaction"
          :contact-name="contactsById.get(item.transaction.contactId)?.name"
          @select="emit('select', $event)"
        />
      </div>
    </li>
  </ul>
</template>
