<script setup lang="ts">
import type { ToastItem } from '../../composables/useToast'

defineProps<{ toasts: readonly ToastItem[] }>()
const emit = defineEmits<{ dismiss: [id: number] }>()

const kindClass: Record<ToastItem['kind'], string> = {
  success: 'bg-teal-700 text-white',
  error: 'bg-red-600 text-white',
  info: 'bg-slate-800 text-white',
}
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-0 z-50 flex flex-col items-center gap-2 px-4"
    style="bottom: calc(env(safe-area-inset-bottom) + 5rem)"
    aria-live="polite"
  >
    <button
      v-for="t in toasts"
      :key="t.id"
      type="button"
      class="pointer-events-auto max-w-sm rounded-lg px-4 py-2 text-left text-sm shadow-lg"
      :class="kindClass[t.kind]"
      @click="emit('dismiss', t.id)"
    >
      {{ t.message }}
    </button>
  </div>
</template>
