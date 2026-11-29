import { computed, reactive, ref } from 'vue'
import { contactService } from '../services/contactService'
import { useAuthStore } from '../stores/auth'
import type { Contact, ContactField, ContactInput } from '../types'
import { isAppError, toAppError } from '../utils/errors'
import { validateContactInput } from '../utils/validation'
import { useSafeBack } from './useSafeBack'
import { useToast } from './useToast'
import { useWriteTracker } from './useWriteTracker'

/**
 * Form tambah/ubah kontak. `contactId` diisi untuk mode ubah.
 * Simpan TIDAK menunggu `committed` (§7): toast + navigasi langsung.
 */
export function useContactForm(contactId?: string) {
  const auth = useAuthStore()
  const track = useWriteTracker()
  const goBack = useSafeBack(() =>
    contactId ? { name: 'contact-detail', params: { id: contactId } } : { name: 'contacts' },
  )
  const toast = useToast()

  const form = reactive<ContactInput>({ name: '', phone: '', note: '' })
  const errors = ref<Partial<Record<ContactField, string>>>({})
  const saving = ref(false)
  const isEdit = computed(() => !!contactId)

  /** Isi form dari kontak yang ada (mode ubah). */
  function fill(contact: Pick<Contact, 'name' | 'phone' | 'note'>): void {
    form.name = contact.name
    form.phone = contact.phone
    form.note = contact.note
    errors.value = {}
  }

  /** @returns true jika tersimpan (tulis lokal berhasil). */
  function submit(): boolean {
    if (saving.value) return false
    const uid = auth.uid
    if (!uid) {
      toast.error('Sesi tidak ditemukan. Silakan masuk lagi.')
      return false
    }
    const input: ContactInput = {
      name: form.name.trim(),
      phone: form.phone.trim(),
      note: form.note.trim(),
    }
    const result = validateContactInput(input)
    if (!result.ok) {
      errors.value = result.errors
      return false
    }
    errors.value = {}
    saving.value = true
    try {
      const handle = contactId
        ? contactService.update(uid, contactId, input)
        : contactService.create(uid, input)
      track(handle)
      toast.success(contactId ? 'Kontak diperbarui' : 'Kontak ditambahkan')
      goBack()
      return true
    } catch (e) {
      toast.error(isAppError(e) ? e.message : toAppError(e).message)
      return false
    } finally {
      saving.value = false
    }
  }

  return { form, errors, saving, isEdit, fill, submit, cancel: goBack }
}
