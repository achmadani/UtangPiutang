<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { MAX_AMOUNT } from '../../utils/limits'

const props = defineProps<{
  /** Integer Rupiah; null = kosong. */
  modelValue: number | null
  label?: string
  error?: string
  hint?: string
  disabled?: boolean
  required?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [value: number | null] }>()
const id = useId()

function format(value: number | null): string {
  return value === null ? '' : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(value)
}

const display = ref(format(props.modelValue))
watch(
  () => props.modelValue,
  (value) => {
    display.value = format(value)
  },
)

function onInput(event: Event): void {
  const el = event.target as HTMLInputElement
  const digits = el.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '')
  let next: number | null = digits === '' ? null : Number(digits)
  if (next !== null && next > MAX_AMOUNT) next = props.modelValue // tolak ketikan melebihi batas
  display.value = format(next)
  el.value = display.value
  if (next !== props.modelValue) emit('update:modelValue', next)
}
</script>

<template>
  <div class="space-y-1">
    <label v-if="label" :for="id" class="block text-sm font-medium text-slate-700 dark:text-slate-200">
      {{ label }}<span v-if="required" class="text-red-600 dark:text-red-400"> *</span>
    </label>
    <div class="relative">
      <span class="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-500 dark:text-slate-400">Rp</span>
      <input
        :id="id"
        :value="display"
        type="text"
        inputmode="numeric"
        autocomplete="off"
        placeholder="0"
        :disabled="disabled"
        :aria-invalid="!!error"
        class="block min-h-11 w-full rounded-lg border bg-white py-2 pr-3 pl-10 text-base text-slate-900 dark:bg-slate-900 dark:text-slate-100 focus:outline focus:outline-2 focus:outline-teal-600 disabled:bg-slate-100 dark:disabled:bg-slate-800"
        :class="error ? 'border-red-500' : 'border-slate-300 dark:border-slate-600'"
        @input="onInput"
      />
    </div>
    <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
    <p v-else-if="hint" class="text-sm text-slate-500 dark:text-slate-400">{{ hint }}</p>
  </div>
</template>
