import type { RouteRecordRaw } from 'vue-router'

export const settingsRoutes: RouteRecordRaw[] = [
  {
    path: '/pengaturan',
    name: 'settings',
    component: () => import('../../views/SettingsView.vue'),
    meta: { requiresAuth: true, title: 'Pengaturan' },
  },
]
