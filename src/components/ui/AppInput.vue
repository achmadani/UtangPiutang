<script setup lang="ts">
import { useId } from 'vue'

withDefaults(
  defineProps<{
    modelValue: string
    label?: string
    type?: string
    placeholder?: string
    error?: string
    hint?: string
    maxlength?: number
    inputmode?: 'text' | 'numeric' | 'tel' | 'email' | 'search' | 'decimal'
    autocomplete?: string
    disabled?: boolean
    required?: boolean
    /** Jika diisi, tampil sebagai textarea multi baris dengan tinggi awal sebanyak `rows`. */
    rows?: number
  }>(),
  { type: 'text', disabled: false, required: false },
)
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const id = useId()
</script>

<template>
  <div class="space-y-1">
    <label v-if="label" :for="id" class="block text-sm font-medium text-slate-700 dark:text-slate-200">
      {{ label }}<span v-if="required" class="text-red-600 dark:text-red-400"> *</span>
    </label>
    <textarea
      v-if="rows"
      :id="id"
      :value="modelValue"
      :placeholder="placeholder"
      :maxlength="maxlength"
      :autocomplete="autocomplete"
      :rows="rows"
      :disabled="disabled"
      :aria-invalid="!!error"
      class="block w-full resize-y rounded-lg border bg-white px-3 py-2 text-base text-slate-900 dark:bg-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline focus:outline-2 focus:outline-teal-600 disabled:bg-slate-100 dark:disabled:bg-slate-800"
      :class="error ? 'border-red-500' : 'border-slate-300 dark:border-slate-600'"
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
    />
    <input
      v-else
      :id="id"
      :value="modelValue"
      :type="type"
      :placeholder="placeholder"
      :maxlength="maxlength"
      :inputmode="inputmode"
      :autocomplete="autocomplete"
      :disabled="disabled"
      :aria-invalid="!!error"
      class="block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-base text-slate-900 dark:bg-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline focus:outline-2 focus:outline-teal-600 disabled:bg-slate-100 dark:disabled:bg-slate-800"
      :class="error ? 'border-red-500' : 'border-slate-300 dark:border-slate-600'"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
    <p v-if="error" class="text-sm text-red-600 dark:text-red-400">{{ error }}</p>
    <p v-else-if="hint" class="text-sm text-slate-500 dark:text-slate-400">{{ hint }}</p>
  </div>
</template>
