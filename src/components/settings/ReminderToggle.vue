<script setup lang="ts">
defineProps<{ modelValue: boolean; disabled?: boolean; hint?: string }>()
const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()
</script>

<template>
  <div class="flex items-center justify-between gap-4">
    <div class="min-w-0">
      <p id="reminder-label" class="font-medium text-slate-800 dark:text-slate-100">Pengingat jatuh tempo</p>
      <p class="text-sm text-slate-500 dark:text-slate-400">
        {{ hint ?? 'Notifikasi H-1 dan hari H pukul 08:00 untuk transaksi yang belum lunas.' }}
      </p>
    </div>
    <button
      type="button"
      role="switch"
      aria-labelledby="reminder-label"
      :aria-checked="modelValue"
      :disabled="disabled"
      class="relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors disabled:opacity-60"
      :class="modelValue ? 'bg-teal-700 dark:bg-teal-600' : 'bg-slate-300 dark:bg-slate-600'"
      @click="emit('update:modelValue', !modelValue)"
    >
      <span
        class="inline-block size-5 rounded-full bg-white shadow transition-transform"
        :class="modelValue ? 'translate-x-6' : 'translate-x-1'"
      />
    </button>
  </div>
</template>
