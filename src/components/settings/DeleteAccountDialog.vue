<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useBackHandler } from '../../composables/useBackHandler'
import AppButton from '../ui/AppButton.vue'
import AppInput from '../ui/AppInput.vue'

const props = defineProps<{
  open: boolean
  confirmText: string
  running: boolean
  stepLabel: string
  error: string | null
  canConfirm: boolean
}>()
const emit = defineEmits<{ 'update:confirmText': [value: string]; close: []; confirm: [] }>()

useBackHandler(
  computed(() => props.open),
  () => {
    if (!props.running) emit('close')
    return true
  },
)

const dialog = ref<HTMLElement | null>(null)

watch(
  () => props.open,
  async (open) => {
    if (!open) return
    await nextTick()
    dialog.value?.querySelector<HTMLElement>('input')?.focus()
  },
)

function onKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && !props.running) emit('close')
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 sm:items-center"
      @click.self="!running && emit('close')"
      @keydown="onKeydown"
    >
      <form
        ref="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-account-title"
        class="w-full max-w-sm space-y-4 rounded-2xl bg-white p-5 shadow-xl dark:bg-slate-900"
        @submit.prevent="canConfirm && emit('confirm')"
      >
        <h2 id="delete-account-title" class="text-lg font-semibold text-red-700 dark:text-red-400">Hapus semua data</h2>
        <div class="space-y-2 text-sm text-slate-600 dark:text-slate-400">
          <p>
            <strong>Semua data Utang Piutang</strong> (kontak, transaksi, dan pembayaran) akan dihapus
            permanen dan tidak bisa dikembalikan. Setelah itu Anda akan keluar.
          </p>
          <p>
            Akun Google Anda <strong>tidak</strong> dihapus dan tetap bisa dipakai di aplikasi lain.
          </p>
          <p>Perlu koneksi internet dan Anda akan diminta masuk ulang untuk verifikasi.</p>
        </div>
        <AppInput
          :model-value="confirmText"
          label="Ketik HAPUS untuk melanjutkan"
          placeholder="HAPUS"
          autocomplete="off"
          :disabled="running"
          @update:model-value="emit('update:confirmText', $event)"
        />
        <p v-if="running" class="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200" role="status">
          <svg class="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" class="opacity-25" />
            <path d="M4 12a8 8 0 0 1 8-8" stroke="currentColor" stroke-width="4" stroke-linecap="round" />
          </svg>
          {{ stepLabel }}
        </p>
        <p v-if="error" class="text-sm text-red-600 dark:text-red-400" role="alert">{{ error }}</p>
        <div class="flex justify-end gap-2">
          <AppButton variant="secondary" :disabled="running" @click="emit('close')">Batal</AppButton>
          <AppButton type="submit" variant="danger" :loading="running" :disabled="!canConfirm">
            Hapus data
          </AppButton>
        </div>
      </form>
    </div>
  </Teleport>
</template>
