<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import TransactionTypeToggle from '../../components/transaction/TransactionTypeToggle.vue'
import AmountInput from '../../components/ui/AmountInput.vue'
import AppButton from '../../components/ui/AppButton.vue'
import AppInput from '../../components/ui/AppInput.vue'
import DateInput from '../../components/ui/DateInput.vue'
import SelectInput from '../../components/ui/SelectInput.vue'
import ListState from '../../components/shared/ListState.vue'
import { useDeleteTransaction } from '../../composables/useDeleteTransaction'
import { useSafeBack } from '../../composables/useSafeBack'
import { useWriteTracker } from '../../composables/useWriteTracker'
import { useToast } from '../../composables/useToast'
import { useTransactionForm } from '../../composables/useTransactionForm'
import { transactionService } from '../../services/transactionService'
import { useAuthStore } from '../../stores/auth'
import { useContactsStore } from '../../stores/contacts'
import { useTransactionsStore } from '../../stores/transactions'
import type { TransactionType } from '../../types'
import { toAppError } from '../../utils/errors'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const contacts = useContactsStore()
const transactions = useTransactionsStore()
const track = useWriteTracker()
const goBack = useSafeBack(() =>
  editId.value ? { name: 'transaction-detail', params: { id: editId.value } } : { name: 'transactions' },
)
const toast = useToast()

const editId = computed(() => (typeof route.params.id === 'string' ? route.params.id : null))
const isEdit = computed(() => editId.value !== null)
const current = computed(() => (editId.value ? (transactions.byId.get(editId.value) ?? null) : null))

const { form, errors, load, validate, toInput, changes } = useTransactionForm()
const saving = ref(false)
const loaded = ref(false)

// Mode ubah: isi form sekali setelah transaksi tersedia.
watch(
  current,
  (tx) => {
    if (tx && !loaded.value) {
      load(tx)
      loaded.value = true
    }
  },
  { immediate: true },
)

// Mode tambah: prefill dari query (contactId/type) sekali.
const prefilled = ref(false)
watch(
  [() => contacts.status, () => route.query],
  () => {
    if (isEdit.value || prefilled.value) return
    const type = route.query.type
    if (type === 'utang' || type === 'piutang') form.type = type as TransactionType
    const cid = route.query.contactId
    if (typeof cid === 'string' && cid) {
      if (contacts.status !== 'ready') return
      if (contacts.byId.has(cid)) form.contactId = cid
    }
    prefilled.value = true
  },
  { immediate: true },
)

const contactOptions = computed(() => contacts.items.map((c) => ({ value: c.id, label: c.name })))
const listStatus = computed(() => (contacts.status === 'ready' && isEdit.value ? transactions.status : contacts.status))
const noContacts = computed(() => contacts.status === 'ready' && contacts.items.length === 0)
const { deleting, removeTransaction } = useDeleteTransaction(() => current.value)
const notFound = computed(
  () => isEdit.value && transactions.status === 'ready' && !current.value && !deleting.value,
)
const paidAmount = computed(() => current.value?.paidAmount ?? 0)
const dueMin = computed(() => form.date || undefined)

function retry(): void {
  contacts.retry()
  if (isEdit.value) transactions.retry()
}

function submit(): void {
  if (saving.value || !auth.uid) return
  if (!validate(paidAmount.value)) return
  saving.value = true
  try {
    if (isEdit.value && current.value) {
      const diff = changes(current.value)
      if (Object.keys(diff).length > 0) {
        const handle = transactionService.update(auth.uid, current.value, diff)
        track(handle)
      }
      toast.success('Perubahan tersimpan')
      router.replace({ name: 'transaction-detail', params: { id: current.value.id } })
    } else {
      const handle = transactionService.create(auth.uid, toInput())
      track(handle)
      toast.success('Transaksi tersimpan')
      router.replace({ name: 'transaction-detail', params: { id: handle.id } })
    }
  } catch (e) {
    saving.value = false
    toast.error(toAppError(e).message)
  }
}
</script>

<template>
  <div class="mx-auto w-full max-w-lg space-y-4 p-4">
    <ListState
      :status="listStatus"
      :error="contacts.error ?? transactions.error"
      :empty="notFound || noContacts"
      :empty-title="notFound ? 'Data tidak ditemukan' : 'Belum ada kontak'"
      :empty-description="
        notFound ? undefined : 'Tambahkan kontak dulu sebelum mencatat utang atau piutang.'
      "
      @retry="retry"
    >
      <template #empty>
        <AppButton v-if="noContacts" @click="router.push({ name: 'contact-new' })">Tambah kontak</AppButton>
        <AppButton v-else variant="secondary" @click="router.replace({ name: 'transactions' })">Kembali</AppButton>
      </template>

      <form class="space-y-4" novalidate @submit.prevent="submit">
        <TransactionTypeToggle v-model="form.type" :error="errors.type" />
        <SelectInput
          v-model="form.contactId"
          label="Kontak"
          placeholder="Pilih kontak"
          required
          :options="contactOptions"
          :error="errors.contactId"
        />
        <AmountInput
          v-model="form.amount"
          label="Nominal"
          required
          :error="errors.amount"
          :hint="paidAmount > 0 ? 'Tidak boleh lebih kecil dari yang sudah dibayar' : undefined"
        />
        <DateInput v-model="form.date" label="Tanggal" required :error="errors.date" />
        <DateInput
          v-model="form.dueDate"
          label="Jatuh tempo (opsional)"
          :min="dueMin"
          :error="errors.dueDate"
        />
        <AppInput v-model="form.note" label="Keterangan" :rows="3" :maxlength="500" :error="errors.note" />
        <div class="flex gap-2">
          <AppButton variant="secondary" class="flex-1" @click="goBack">Batal</AppButton>
          <AppButton type="submit" class="flex-1" :loading="saving">Simpan</AppButton>
        </div>
        <button
          v-if="isEdit"
          type="button"
          class="min-h-11 w-full rounded-lg border border-red-600 bg-white dark:bg-slate-900 px-4 py-2 text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 disabled:cursor-not-allowed disabled:opacity-60"
          :disabled="deleting || saving"
          @click="removeTransaction"
        >
          Hapus transaksi
        </button>
      </form>
    </ListState>
  </div>
</template>
