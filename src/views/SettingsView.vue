<script setup lang="ts">
import AppButton from '../components/ui/AppButton.vue'
import { useLogout } from '../composables/useLogout'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const { logout, loggingOut } = useLogout()
</script>

<template>
  <div class="space-y-6 p-4">
    <section class="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <p class="text-sm text-slate-500">Masuk sebagai</p>
      <p class="font-semibold text-slate-800">{{ auth.displayName }}</p>
      <p v-if="auth.user?.email" class="text-sm text-slate-500">{{ auth.user.email }}</p>
    </section>
    <p class="text-center text-sm text-slate-500">Pengaturan lainnya segera hadir.</p>
    <AppButton variant="danger" block :loading="loggingOut" @click="logout">Keluar</AppButton>
  </div>
</template>
