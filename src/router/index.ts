import { createRouter, createWebHashHistory } from 'vue-router'
import { authService } from '../services/authService'
import { contactRoutes } from './routes/contacts'
import { dashboardRoutes } from './routes/dashboard'
import { reportRoutes } from './routes/report'
import { settingsRoutes } from './routes/settings'
import { transactionListRoutes } from './routes/transactionList'
import { transactionRoutes } from './routes/transactions'

const router = createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
      meta: { guestOnly: true, title: 'Masuk' },
    },
    ...dashboardRoutes,
    ...transactionListRoutes,
    ...transactionRoutes,
    ...contactRoutes,
    ...reportRoutes,
    ...settingsRoutes,
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach(async (to) => {
  // Hanya menunggu emisi pertama onAuthStateChanged (jalan offline).
  await authService.ready()
  const user = authService.currentUser()
  if (to.meta.requiresAuth && !user) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.guestOnly && user) {
    return { name: 'dashboard' }
  }
  return true
})

export default router
