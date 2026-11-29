<script setup lang="ts">
import { RouterLink } from 'vue-router'

const items = [
  { name: 'dashboard', label: 'Beranda', icon: 'M3 12l9-9 9 9M5 10v10h5v-6h4v6h5V10' },
  { name: 'transactions', label: 'Transaksi', icon: 'M4 6h16M4 12h16M4 18h10' },
  { name: 'report', label: 'Laporan', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
  { name: 'contacts', label: 'Kontak', icon: 'M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21a8 8 0 0 1 16 0' },
  { name: 'settings', label: 'Pengaturan', icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1l2-1.6-2-3.4-2.4 1a7 7 0 0 0-1.7-1L14.4 3h-4l-.4 3a7 7 0 0 0-1.7 1l-2.4-1-2 3.4L5.9 11a7 7 0 0 0 0 2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 1.7 1l.4 3h4l.4-3a7 7 0 0 0 1.7-1l2.4 1 2-3.4-2-1.6c.1-.3.1-.7.1-1z' },
] as const

defineProps<{ activeName: string | null }>()
</script>

<template>
  <nav
    class="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900"
    style="padding-bottom: env(safe-area-inset-bottom)"
    aria-label="Navigasi utama"
  >
    <ul class="mx-auto flex max-w-xl">
      <li v-for="item in items" :key="item.name" class="flex-1">
        <RouterLink
          :to="{ name: item.name }"
          replace
          class="flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] leading-tight"
          :class="activeName === item.name ? 'font-semibold text-teal-700 dark:text-teal-400' : 'text-slate-500 dark:text-slate-400'"
        >
          <svg class="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" :d="item.icon" />
          </svg>
          {{ item.label }}
        </RouterLink>
      </li>
    </ul>
  </nav>
</template>
