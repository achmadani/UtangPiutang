import type { RouteRecordRaw } from 'vue-router'

export const reportRoutes: RouteRecordRaw[] = [
  {
    path: '/laporan',
    name: 'report',
    component: () => import('../../views/ReportView.vue'),
    meta: { requiresAuth: true, title: 'Laporan' },
  },
]
