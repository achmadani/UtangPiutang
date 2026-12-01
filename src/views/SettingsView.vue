<script setup lang="ts">
import { onMounted, ref } from 'vue'
import pkg from '../../package.json'
import AccountInfo from '../components/settings/AccountInfo.vue'
import DeleteAccountDialog from '../components/settings/DeleteAccountDialog.vue'
import ReminderToggle from '../components/settings/ReminderToggle.vue'
import SettingsSection from '../components/settings/SettingsSection.vue'
import ThemeSelector from '../components/settings/ThemeSelector.vue'
import AppButton from '../components/ui/AppButton.vue'
import { useDeleteAccount } from '../composables/useDeleteAccount'
import { useLogout } from '../composables/useLogout'
import { useToast } from '../composables/useToast'
import { exportService } from '../services/exportService'
import { notificationService } from '../services/notificationService'
import { useAuthStore } from '../stores/auth'
import { useContactsStore } from '../stores/contacts'
import { useSettingsStore } from '../stores/settings'
import { useTransactionsStore } from '../stores/transactions'
import { isAppError, toAppError } from '../utils/errors'

const auth = useAuthStore()
const settings = useSettingsStore()
const transactions = useTransactionsStore()
const contacts = useContactsStore()
const toast = useToast()
const { logout, loggingOut } = useLogout()
const del = useDeleteAccount()

const appVersion = pkg.version
const notificationsSupported = notificationService.isSupported()
const togglingReminder = ref(false)
const exporting = ref(false)

onMounted(() => {
  void settings.syncWithPermission()
})

async function toggleReminder(enabled: boolean): Promise<void> {
  if (togglingReminder.value) return
  togglingReminder.value = true
  try {
    const result = await settings.setNotificationsEnabled(enabled)
    if (result === 'denied') {
      toast.error('Izin notifikasi ditolak. Aktifkan izin notifikasi untuk aplikasi ini di Pengaturan HP.')
    } else if (result === 'unsupported') {
      toast.info('Pengingat hanya tersedia di aplikasi Android/iOS.')
    }
  } finally {
    togglingReminder.value = false
  }
}

async function exportCsv(): Promise<void> {
  if (exporting.value) return
  exporting.value = true
  try {
    const result = await exportService.exportTransactionsCsv(transactions.items, contacts.byId)
    toast.success(
      result.method === 'download'
        ? `${result.rowCount} transaksi diunduh.`
        : `${result.rowCount} transaksi siap dibagikan.`,
    )
  } catch (e) {
    toast.error((isAppError(e) ? e : toAppError(e)).message)
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <div class="space-y-4 p-4">
    <SettingsSection title="Akun">
      <AccountInfo
        :name="auth.displayName"
        :email="auth.user?.email ?? null"
        :photo-url="auth.user?.photoURL ?? null"
      />
    </SettingsSection>

    <SettingsSection title="Tampilan">
      <ThemeSelector :model-value="settings.settings.theme" @update:model-value="settings.save({ theme: $event })" />
    </SettingsSection>

    <SettingsSection title="Notifikasi">
      <ReminderToggle
        :model-value="settings.settings.notificationsEnabled"
        :disabled="togglingReminder || !settings.loaded"
        :hint="notificationsSupported ? undefined : 'Hanya tersedia di aplikasi Android/iOS.'"
        @update:model-value="toggleReminder"
      />
    </SettingsSection>

    <SettingsSection title="Data">
      <p class="text-sm text-slate-500 dark:text-slate-400">Ekspor semua transaksi ke berkas CSV (bisa dibuka di Excel).</p>
      <AppButton
        variant="secondary"
        block
        :loading="exporting"
        :disabled="transactions.status !== 'ready'"
        @click="exportCsv"
      >
        Export CSV
      </AppButton>
    </SettingsSection>

    <AppButton variant="danger" block :loading="loggingOut" @click="logout">Keluar</AppButton>

    <SettingsSection title="Zona berbahaya" danger>
      <p class="text-sm text-slate-600 dark:text-slate-400">
        Menghapus permanen seluruh kontak, transaksi, dan pembayaran Anda di Utang Piutang. Akun Google tidak dihapus.
      </p>
      <AppButton variant="secondary" block @click="del.openDialog">
        <span class="text-red-700 dark:text-red-400">Hapus semua data</span>
      </AppButton>
    </SettingsSection>

    <p class="text-center text-xs text-slate-400 dark:text-slate-500">Versi {{ appVersion }}</p>

    <DeleteAccountDialog
      v-model:confirm-text="del.confirmText.value"
      :open="del.open.value"
      :running="del.running.value"
      :step-label="del.stepLabel.value"
      :error="del.error.value"
      :can-confirm="del.canConfirm.value"
      @close="del.close"
      @confirm="del.submit"
    />
  </div>
</template>
