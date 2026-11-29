<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
</script>

<template>
  <div class="flex flex-col items-center gap-2 px-6 py-16 text-center">
    <div class="mb-2 flex size-14 items-center justify-center rounded-full bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
      <svg class="size-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <path stroke-linecap="round" stroke-linejoin="round" d="M20 13V7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v6m16 0v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4m16 0h-5l-1 2h-4l-1-2H4" />
      </svg>
    </div>
    <h2 class="text-base font-semibold text-slate-800 dark:text-slate-100">{{ title }}</h2>
    <p v-if="description" class="text-sm text-slate-500 dark:text-slate-400">{{ description }}</p>
    <div class="mt-3"><slot /></div>
  </div>
</template>
