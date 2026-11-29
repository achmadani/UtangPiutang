<script setup lang="ts">
defineProps<{ message: string | null; offline: boolean }>()
</script>

<template>
  <div
    v-if="message"
    role="status"
    class="px-4 py-1.5 text-center text-xs font-medium"
    :class="offline ? 'bg-amber-100 text-amber-900' : 'bg-sky-100 text-sky-900'"
  >
    {{ message }}
  </div>
</template>
