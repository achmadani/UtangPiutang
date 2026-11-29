<script setup lang="ts">
import { useId } from 'vue'

export interface SelectOption {
  value: string
  label: string
}

defineProps<{
  modelValue: string
  options: readonly SelectOption[]
  label?: string
  placeholder?: string
  error?: string
  disabled?: boolean
  required?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const id = useId()
</script>

<template>
  <div class="space-y-1">
    <label v-if="label" :for="id" class="block text-sm font-medium text-slate-700 dark:text-slate-200">
      {{ label }}<span v-if="required" class="text-red-600 dark:text-red-400"> *</span>
    </label>
    <select
      :id="id"
      :value="modelValue"
      :disabled="disabled"
      :aria-invalid="!!error"
      class="block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-base text-slate-900 dark:bg-slate-900 dark:text-slate-100 focus:outline focus:outline-2 focus:outline-teal-600 disabled:bg-slate-100 dark:disabled:bg-slate-800"
      :class="error ? 'border-red-500' : 'border-slate-300 dark:border-slate-600'"
      @change="emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
    >
      <option v-if="placeholder" value="">{{ placeholder }}</option>
      <option v-for="o in options" :key="o.value" :value="o.value">{{ o.label }}</option>
    </select>
    <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
  </div>
</template>
