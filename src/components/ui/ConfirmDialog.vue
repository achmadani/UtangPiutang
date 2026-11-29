<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useBackHandler } from '../../composables/useBackHandler'
import AppButton from './AppButton.vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    message?: string
    confirmText?: string
    cancelText?: string
    danger?: boolean
    loading?: boolean
  }>(),
  { confirmText: 'Ya', cancelText: 'Batal', danger: false, loading: false },
)
const emit = defineEmits<{ confirm: []; cancel: [] }>()

useBackHandler(
  computed(() => props.open),
  () => {
    if (!props.loading) emit('cancel')
    return true
  },
)

const dialog = ref<HTMLElement | null>(null)
let previouslyFocused: HTMLElement | null = null

function focusables(): HTMLElement[] {
  return Array.from(
    dialog.value?.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])') ?? [],
  )
}

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    if (!props.loading) emit('cancel')
    return
  }
  if (event.key !== 'Tab') return
  const items = focusables()
  if (items.length === 0) return
  const first = items[0]!
  const last = items[items.length - 1]!
  const active = document.activeElement
  if (event.shiftKey && (active === first || !dialog.value?.contains(active))) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (active === last || !dialog.value?.contains(active))) {
    event.preventDefault()
    first.focus()
  }
}

watch(
  () => props.open,
  async (open) => {
    if (open) {
      previouslyFocused = document.activeElement as HTMLElement | null
      window.addEventListener('keydown', onKeydown)
      await nextTick()
      dialog.value?.querySelector<HTMLElement>('[data-cancel]')?.focus()
    } else {
      window.removeEventListener('keydown', onKeydown)
      previouslyFocused?.focus?.()
      previouslyFocused = null
    }
  },
  { immediate: true },
)
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
      @click.self="!loading && emit('cancel')"
    >
      <div
        ref="dialog"
        role="alertdialog"
        aria-modal="true"
        class="w-full max-w-sm space-y-4 rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900"
      >
        <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100">{{ title }}</h2>
        <p v-if="message" class="text-sm text-slate-600 dark:text-slate-400">{{ message }}</p>
        <slot />
        <div class="flex justify-end gap-2">
          <AppButton variant="secondary" data-cancel :disabled="loading" @click="emit('cancel')">
            {{ cancelText }}
          </AppButton>
          <AppButton :variant="danger ? 'danger' : 'primary'" :loading="loading" @click="emit('confirm')">
            {{ confirmText }}
          </AppButton>
        </div>
      </div>
    </div>
  </Teleport>
</template>
