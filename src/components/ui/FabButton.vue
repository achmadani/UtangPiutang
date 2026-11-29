<script setup lang="ts">
defineProps<{ label: string }>()
</script>

<template>
  <button
    type="button"
    :aria-label="label"
    class="fixed right-4 z-20 flex size-14 items-center justify-center rounded-full bg-teal-700 text-white shadow-lg dark:bg-teal-800 dark:shadow-none dark:ring-1 dark:ring-teal-600 hover:bg-teal-800 active:bg-teal-900"
    style="bottom: calc(env(safe-area-inset-bottom) + 4.5rem)"
  >
    <slot>
      <svg class="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path stroke-linecap="round" d="M12 5v14M5 12h14" />
      </svg>
    </slot>
  </button>
</template>
