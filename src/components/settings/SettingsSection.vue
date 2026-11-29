<script setup lang="ts">
defineProps<{ title?: string; danger?: boolean }>()
</script>

<template>
  <section
    class="space-y-3 rounded-xl bg-white p-4 shadow-sm ring-1"
    :class="danger ? 'ring-red-200' : 'ring-slate-200'"
  >
    <h2 v-if="title" class="text-sm font-semibold" :class="danger ? 'text-red-700' : 'text-slate-700'">
      {{ title }}
    </h2>
    <slot />
  </section>
</template>
