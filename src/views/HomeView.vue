<script setup lang="ts">
import { formatRupiah } from '../utils/format'
</script>

<template>
  <main class="min-h-screen bg-slate-50 p-6">
    <h1 class="text-2xl font-bold text-slate-800">Catatan Utang Piutang</h1>
    <p class="mt-4 text-lg text-slate-600">Contoh: {{ formatRupiah(1250000) }}</p>
  </main>
</template>
