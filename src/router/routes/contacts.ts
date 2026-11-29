import type { RouteRecordRaw } from 'vue-router'

export const contactRoutes: RouteRecordRaw[] = [
  {
    path: '/kontak',
    name: 'contacts',
    component: () => import('../../views/contacts/ContactListView.vue'),
    meta: { requiresAuth: true, title: 'Kontak' },
  },
  {
    path: '/kontak/baru',
    name: 'contact-new',
    component: () => import('../../views/contacts/ContactFormView.vue'),
    meta: { requiresAuth: true, title: 'Kontak Baru' },
  },
  {
    path: '/kontak/:id',
    name: 'contact-detail',
    component: () => import('../../views/contacts/ContactDetailView.vue'),
    meta: { requiresAuth: true, title: 'Detail Kontak' },
  },
  {
    path: '/kontak/:id/ubah',
    name: 'contact-edit',
    component: () => import('../../views/contacts/ContactFormView.vue'),
    meta: { requiresAuth: true, title: 'Ubah Kontak' },
  },
]
