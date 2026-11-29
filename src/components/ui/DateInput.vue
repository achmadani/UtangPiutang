<script setup lang="ts">
import { useId } from 'vue'

defineProps<{
  /** 'YYYY-MM-DD' atau '' jika kosong. */
  modelValue: string
  label?: string
  error?: string
  hint?: string
  min?: string
  max?: string
  disabled?: boolean
  required?: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const id = useId()
</script>

<template>
  <div class="space-y-1">
    <label v-if="label" :for="id" class="block text-sm font-medium text-slate-700">
      {{ label }}<span v-if="required" class="text-red-600"> *</span>
    </label>
    <input
      :id="id"
      :value="modelValue"
      type="date"
      :min="min"
      :max="max"
      :disabled="disabled"
      :aria-invalid="!!error"
      class="block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-base text-slate-900 focus:outline focus:outline-2 focus:outline-teal-600 disabled:bg-slate-100"
      :class="error ? 'border-red-500' : 'border-slate-300'"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
    <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
    <p v-else-if="hint" class="text-sm text-slate-500">{{ hint }}</p>
  </div>
</template>
