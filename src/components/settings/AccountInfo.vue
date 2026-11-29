<script setup lang="ts">
import { computed, ref } from 'vue'

const props = defineProps<{ name: string; email: string | null; photoUrl: string | null }>()
const imageFailed = ref(false)
const initial = computed(() => (props.name.trim()[0] ?? '?').toUpperCase())
</script>

<template>
  <div class="flex items-center gap-3">
    <img
      v-if="photoUrl && !imageFailed"
      :src="photoUrl"
      alt=""
      referrerpolicy="no-referrer"
      class="size-12 rounded-full object-cover"
      @error="imageFailed = true"
    />
    <div
      v-else
      class="flex size-12 items-center justify-center rounded-full bg-teal-100 text-lg font-semibold text-teal-800 dark:bg-teal-900/40 dark:text-teal-400"
      aria-hidden="true"
    >
      {{ initial }}
    </div>
    <div class="min-w-0">
      <p class="truncate font-semibold text-slate-800 dark:text-slate-100">{{ name }}</p>
      <p v-if="email" class="truncate text-sm text-slate-500 dark:text-slate-400">{{ email }}</p>
    </div>
  </div>
</template>
