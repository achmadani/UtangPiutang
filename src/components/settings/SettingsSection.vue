<script setup lang="ts">
defineProps<{ title?: string; danger?: boolean }>()
</script>

<template>
  <section
    class="space-y-3 rounded-xl bg-white p-4 shadow ring-1 dark:bg-slate-900 dark:shadow-none"
    :class="danger ? 'ring-red-200 dark:ring-red-800' : 'ring-slate-200 dark:ring-slate-700'"
  >
    <h2 v-if="title" class="text-sm font-semibold" :class="danger ? 'text-red-700 dark:text-red-400' : 'text-slate-700 dark:text-slate-200'">
      {{ title }}
    </h2>
    <slot />
  </section>
</template>
