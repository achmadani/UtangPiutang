<script setup lang="ts">
defineProps<{ message: string | null; offline: boolean }>()
</script>

<template>
  <div
    v-if="message"
    role="status"
    class="px-4 py-1.5 text-center text-xs font-medium"
    :class="offline ? 'bg-amber-100 text-amber-900 dark:bg-amber-900/30 dark:text-amber-300' : 'bg-sky-100 text-sky-900 dark:bg-sky-900/30 dark:text-sky-300'"
  >
    {{ message }}
  </div>
</template>
