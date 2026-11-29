import type { RouteRecordRaw } from 'vue-router'

export const transactionListRoutes: RouteRecordRaw[] = [
  {
    path: '/transaksi',
    name: 'transactions',
    component: () => import('../../views/transactions/TransactionListView.vue'),
    meta: { requiresAuth: true, title: 'Transaksi' },
  },
]
