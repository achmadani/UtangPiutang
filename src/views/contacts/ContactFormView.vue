<script setup lang="ts">
import { computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import ContactForm from '../../components/contact/ContactForm.vue'
import ListState from '../../components/shared/ListState.vue'
import { useContactForm } from '../../composables/useContactForm'
import { useContactsStore } from '../../stores/contacts'

const route = useRoute()
const contacts = useContactsStore()

const contactId = typeof route.params.id === 'string' ? route.params.id : undefined
const { form, errors, saving, isEdit, fill, submit, cancel } = useContactForm(contactId)

const existing = computed(() => (contactId ? contacts.byId.get(contactId) : undefined))
const notFound = computed(() => isEdit.value && contacts.status === 'ready' && !existing.value)

// Isi form sekali saat data kontak tersedia (jangan timpa ketikan user saat snapshot berubah).
let filled = false
watch(
  existing,
  (c) => {
    if (c && !filled) {
      filled = true
      fill(c)
    }
  },
  { immediate: true },
)
</script>

<template>
  <ListState v-if="isEdit && !existing" :status="notFound ? 'ready' : contacts.status" :error="contacts.error" empty empty-title="Data tidak ditemukan" @retry="contacts.retry()">
    <template #empty>
      <button type="button" class="text-sm font-semibold text-teal-700 dark:text-teal-400" @click="cancel">Kembali</button>
    </template>
  </ListState>
  <ContactForm
    v-else
    :form="form"
    :errors="errors"
    :saving="saving"
    :submit-label="isEdit ? 'Simpan perubahan' : 'Simpan'"
    @submit="submit"
    @cancel="cancel"
  />
</template>
