<script setup lang="ts">
defineProps<{ title: string; showBack: boolean }>()
const emit = defineEmits<{ back: [] }>()
</script>

<template>
  <header
    class="sticky top-0 z-30 flex items-center gap-2 bg-teal-700 px-4 dark:bg-teal-800 pb-3 text-white"
    style="padding-top: calc(env(safe-area-inset-top) + 0.75rem)"
  >
    <button
      v-if="showBack"
      type="button"
      class="-ml-2 flex size-9 items-center justify-center rounded-full hover:bg-white/10"
      aria-label="Kembali"
      @click="emit('back')"
    >
      <svg class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
      </svg>
    </button>
    <h1 id="header-title" class="min-w-0 flex-1 truncate text-lg font-semibold">{{ title }}</h1>
    <!-- Target <Teleport to="#header-actions"> dari view -->
    <div id="header-actions" class="flex shrink-0 items-center gap-1"></div>
  </header>
</template>
