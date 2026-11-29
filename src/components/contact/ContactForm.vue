<script setup lang="ts">
import type { ContactField, ContactInput } from '../../types'
import AppButton from '../ui/AppButton.vue'
import AppInput from '../ui/AppInput.vue'
import { NAME_MAX, NOTE_MAX, PHONE_MAX } from '../../utils/limits'

defineProps<{
  form: ContactInput
  errors: Partial<Record<ContactField, string>>
  saving?: boolean
  submitLabel: string
}>()
const emit = defineEmits<{ submit: []; cancel: [] }>()
</script>

<template>
  <form class="space-y-4 p-4" novalidate @submit.prevent="emit('submit')">
    <AppInput v-model="form.name" label="Nama" required :maxlength="NAME_MAX" :error="errors.name" autocomplete="off" />
    <AppInput
      v-model="form.phone"
      label="No. HP (opsional)"
      type="tel"
      inputmode="tel"
      :maxlength="PHONE_MAX"
      :error="errors.phone"
      autocomplete="off"
    />
    <div class="space-y-1">
      <label for="contact-note" class="block text-sm font-medium text-slate-700 dark:text-slate-200">Catatan (opsional)</label>
      <textarea
        id="contact-note"
        v-model="form.note"
        rows="3"
        :maxlength="NOTE_MAX"
        class="block w-full rounded-lg border bg-white dark:bg-slate-900 px-3 py-2 text-base text-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 focus:outline focus:outline-2 focus:outline-teal-600"
        :class="errors.note ? 'border-red-500' : 'border-slate-300 dark:border-slate-600'"
      />
      <p v-if="errors.note" class="text-sm text-red-600 dark:text-red-400">{{ errors.note }}</p>
    </div>
    <div class="flex gap-2">
      <AppButton variant="secondary" class="flex-1" @click="emit('cancel')">Batal</AppButton>
      <AppButton type="submit" class="flex-1" :loading="saving">{{ submitLabel }}</AppButton>
    </div>
  </form>
</template>
