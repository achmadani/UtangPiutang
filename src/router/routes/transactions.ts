import type { RouteRecordRaw } from 'vue-router'

export const transactionRoutes: RouteRecordRaw[] = [
  {
    path: '/transaksi/baru',
    name: 'transaction-new',
    component: () => import('../../views/transactions/TransactionFormView.vue'),
    meta: { requiresAuth: true, title: 'Transaksi Baru' },
  },
  {
    path: '/transaksi/:id',
    name: 'transaction-detail',
    component: () => import('../../views/transactions/TransactionDetailView.vue'),
    meta: { requiresAuth: true, title: 'Detail Transaksi' },
  },
  {
    path: '/transaksi/:id/ubah',
    name: 'transaction-edit',
    component: () => import('../../views/transactions/TransactionFormView.vue'),
    meta: { requiresAuth: true, title: 'Ubah Transaksi' },
  },
]
