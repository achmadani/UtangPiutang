<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import PaymentForm from '../../components/payment/PaymentForm.vue'
import PaymentList from '../../components/payment/PaymentList.vue'
import ListState from '../../components/shared/ListState.vue'
import TransactionSummary from '../../components/transaction/TransactionSummary.vue'
import AppButton from '../../components/ui/AppButton.vue'
import { useConfirm } from '../../composables/useConfirm'
import { useHeaderTitle } from '../../composables/useHeaderTitle'
import { usePaymentForm } from '../../composables/usePaymentForm'
import { usePayments } from '../../composables/usePayments'
import { useWriteTracker } from '../../composables/useWriteTracker'
import { useToast } from '../../composables/useToast'
import { paymentService } from '../../services/paymentService'
import { transactionService } from '../../services/transactionService'
import { useAuthStore } from '../../stores/auth'
import { useContactsStore } from '../../stores/contacts'
import { useTransactionsStore } from '../../stores/transactions'
import type { Payment } from '../../types'
import { remaining } from '../../utils/calc'
import { formatRupiah } from '../../utils/format'
import { toAppError } from '../../utils/errors'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const contacts = useContactsStore()
const transactions = useTransactionsStore()
const toast = useToast()
const { confirm } = useConfirm()

const txId = computed(() => String(route.params.id ?? ''))
const tx = computed(() => transactions.byId.get(txId.value) ?? null)
const contactName = computed(() => (tx.value ? contacts.byId.get(tx.value.contactId)?.name : undefined))
const sisa = computed(() => (tx.value ? remaining(tx.value.amount, tx.value.paidAmount) : 0))
const notFound = computed(() => transactions.status === 'ready' && !tx.value && !deleting.value)

useHeaderTitle(() => contactName.value)

const { payments, status: paymentsStatus, error: paymentsError, retry: retryPayments } = usePayments(
  () => tx.value?.id,
)
const payForm = usePaymentForm(() => ({
  remaining: sisa.value,
  transactionDate: tx.value?.date ?? '',
}))

const deleting = ref(false)

const track = useWriteTracker()

function addPayment(): void {
  if (!tx.value || !auth.uid || !payForm.validate()) return
  try {
    track(paymentService.add(auth.uid, tx.value, payForm.toInput()))
    payForm.reset()
    toast.success('Pembayaran tersimpan')
  } catch (e) {
    toast.error(toAppError(e).message)
  }
}

async function removePayment(payment: Payment): Promise<void> {
  if (!tx.value || !auth.uid) return
  const ok = await confirm({
    title: 'Hapus pembayaran?',
    message: `Pembayaran ${formatRupiah(payment.amount)} akan dihapus dan ${
      tx.value.type === 'utang' ? 'sisa utang Anda' : 'sisa tagihan'
    } bertambah kembali.`,
    confirmText: 'Hapus',
    danger: true,
  })
  if (!ok || !tx.value) return
  try {
    track(paymentService.remove(auth.uid, tx.value, payment))
    toast.success('Pembayaran dihapus')
  } catch (e) {
    toast.error(toAppError(e).message)
  }
}

async function removeTransaction(): Promise<void> {
  if (!tx.value || !auth.uid || deleting.value) return
  const ok = await confirm({
    title: 'Hapus transaksi?',
    message: 'Transaksi beserta seluruh riwayat pembayarannya akan dihapus permanen.',
    confirmText: 'Hapus',
    danger: true,
  })
  if (!ok || !tx.value) return
  deleting.value = true
  try {
    track(await transactionService.remove(auth.uid, tx.value))
    toast.success('Transaksi dihapus')
    router.replace({ name: 'transactions' })
  } catch (e) {
    deleting.value = false
    toast.error(toAppError(e).message)
  }
}
</script>

<template>
  <div class="mx-auto w-full max-w-lg space-y-4 p-4">
    <Teleport v-if="tx" to="#header-actions">
      <div class="flex items-center">
        <button
          type="button"
          class="min-h-11 px-3 text-sm font-medium text-white"
          @click="router.push({ name: 'transaction-edit', params: { id: tx.id } })"
        >
          Ubah
        </button>
        <button
          type="button"
          class="min-h-11 px-3 text-sm font-medium text-white disabled:opacity-60"
          :disabled="deleting"
          @click="removeTransaction"
        >
          Hapus
        </button>
      </div>
    </Teleport>

    <ListState
      :status="transactions.status"
      :error="transactions.error"
      :empty="notFound"
      empty-title="Data tidak ditemukan"
      @retry="transactions.retry()"
    >
      <template #empty>
        <AppButton variant="secondary" @click="router.replace({ name: 'transactions' })">Kembali</AppButton>
      </template>

      <template v-if="tx">
        <TransactionSummary :transaction="tx" :contact-name="contactName" />

        <PaymentForm
          v-model:amount="payForm.form.amount"
          v-model:date="payForm.form.date"
          v-model:note="payForm.form.note"
          :errors="payForm.errors.value"
          :remaining="sisa"
          @submit="addPayment"
          @pay-in-full="payForm.payInFull"
        />

        <section class="space-y-2">
          <h2 class="text-base font-semibold text-slate-900">Riwayat pembayaran</h2>
          <ListState :status="paymentsStatus" :error="paymentsError" @retry="retryPayments">
            <PaymentList :payments="payments" @remove="removePayment" />
          </ListState>
        </section>
      </template>
    </ListState>
  </div>
</template>
