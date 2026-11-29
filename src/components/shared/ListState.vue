<script setup lang="ts">
import AppButton from '../ui/AppButton.vue'
import EmptyState from '../ui/EmptyState.vue'

withDefaults(
  defineProps<{
    status: 'idle' | 'loading' | 'ready' | 'error'
    error?: { message: string } | null
    /** true jika status ready tapi tidak ada data. */
    empty?: boolean
    emptyTitle?: string
    emptyDescription?: string
  }>(),
  { error: null, empty: false, emptyTitle: 'Belum ada data' },
)
const emit = defineEmits<{ retry: [] }>()
</script>

<template>
  <div v-if="status === 'idle' || status === 'loading'" class="py-16 text-center text-sm text-slate-500 dark:text-slate-400" role="status">
    Memuat…
  </div>
  <EmptyState v-else-if="status === 'error'" title="Gagal memuat data" :description="error?.message">
    <AppButton @click="emit('retry')">Coba lagi</AppButton>
  </EmptyState>
  <EmptyState v-else-if="empty" :title="emptyTitle" :description="emptyDescription">
    <slot name="empty" />
  </EmptyState>
  <slot v-else />
</template>
