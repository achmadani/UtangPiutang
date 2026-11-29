<script setup lang="ts">
import { ref } from 'vue'
import type { ThemeSetting } from '../../types'

const props = defineProps<{ modelValue: ThemeSetting }>()
const emit = defineEmits<{ 'update:modelValue': [value: ThemeSetting] }>()

const options: { value: ThemeSetting; label: string }[] = [
  { value: 'system', label: 'Ikuti sistem' },
  { value: 'light', label: 'Terang' },
  { value: 'dark', label: 'Gelap' },
]

const buttons = ref<HTMLButtonElement[]>([])

function select(value: ThemeSetting): void {
  if (value !== props.modelValue) emit('update:modelValue', value)
}

/** Navigasi panah antar radio (roving tabindex). */
function onKeydown(event: KeyboardEvent, index: number): void {
  let next = index
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % options.length
  else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + options.length) % options.length
  else return
  event.preventDefault()
  select(options[next].value)
  buttons.value[next]?.focus()
}
</script>

<template>
  <div role="radiogroup" aria-label="Tema tampilan" class="flex rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
    <button
      v-for="(o, i) in options"
      :key="o.value"
      :ref="(el) => { if (el) buttons[i] = el as HTMLButtonElement }"
      type="button"
      role="radio"
      :aria-checked="modelValue === o.value"
      :tabindex="modelValue === o.value ? 0 : -1"
      class="min-h-10 flex-1 rounded-md px-2 text-sm font-medium transition-colors"
      :class="
        modelValue === o.value
          ? 'bg-white text-teal-700 shadow dark:bg-slate-900 dark:text-teal-400 dark:shadow-none dark:ring-1 dark:ring-slate-700'
          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
      "
      @click="select(o.value)"
      @keydown="onKeydown($event, i)"
    >
      {{ o.label }}
    </button>
  </div>
</template>
