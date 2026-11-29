import { onScopeDispose, ref, toValue, watchEffect, type MaybeRefOrGetter } from 'vue'

const override = ref<string | null>(null)

/**
 * Judul header dinamis. View memanggil `useHeaderTitle(() => contact.value?.name)`
 * (otomatis dikembalikan ke meta.title saat view dilepas). App.vue membaca `title`.
 */
export function useHeaderTitle(source?: MaybeRefOrGetter<string | null | undefined>) {
  if (source !== undefined) {
    watchEffect(() => {
      override.value = toValue(source) || null
    })
    onScopeDispose(() => {
      override.value = null
    })
  }
  return { title: override }
}
