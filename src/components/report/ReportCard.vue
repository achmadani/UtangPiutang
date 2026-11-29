<script setup lang="ts">
defineProps<{
  title: string
  subtitle?: string
  empty?: boolean
  emptyText?: string
}>()
</script>

<template>
  <section class="rounded-xl bg-white p-4 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-slate-700">
    <h2 class="text-base font-semibold text-slate-800 dark:text-slate-100">{{ title }}</h2>
    <p v-if="subtitle" class="text-sm text-slate-500 dark:text-slate-400">{{ subtitle }}</p>
    <p v-if="empty" class="py-6 text-center text-sm text-slate-500 dark:text-slate-400">{{ emptyText ?? 'Belum ada data untuk periode ini.' }}</p>
    <div v-else class="mt-3"><slot /></div>
  </section>
</template>
