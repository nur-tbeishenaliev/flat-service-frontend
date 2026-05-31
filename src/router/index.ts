import { createRouter, createWebHistory, type RouteLocationNormalized } from 'vue-router';
import { hasSession } from '../auth/session';

const HomeView = () => import('../views/HomeView.vue');
const LoginView = () => import('../views/LoginView.vue');
const UsersSearchView = () => import('../views/UsersSearchView.vue');
const RegisterUserView = () => import('../views/RegisterUserView.vue');
const FlatCardsSearchView = () => import('../views/FlatCardsSearchView.vue');
const CardCreateView = () => import('../views/CardCreateView.vue');
const CardEditView = () => import('../views/CardEditView.vue');
const BuyRequestsView = () => import('../views/BuyRequestsView.vue');
const SellRequestsView = () => import('../views/SellRequestsView.vue');

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: LoginView,
      meta: { public: true },
    },
    {
      path: '/register',
      name: 'register',
      component: RegisterUserView,
      meta: { public: true },
    },
    {
      path: '/',
      name: 'home',
      component: HomeView,
      meta: { public: false },
    },
    {
      path: '/users',
      name: 'users',
      component: UsersSearchView,
      meta: { public: false },
    },
    {
      path: '/cards',
      name: 'cards',
      component: FlatCardsSearchView,
      meta: { public: false },
    },
    {
      path: '/cards/new',
      name: 'card-create',
      component: CardCreateView,
      meta: { public: false },
    },
    {
      path: '/cards/:id/edit',
      name: 'card-edit',
      component: CardEditView,
      meta: { public: false },
    },
    {
      path: '/buy-requests',
      name: 'buy-requests',
      component: BuyRequestsView,
      meta: { public: false },
    },
    {
      path: '/sell-requests',
      name: 'sell-requests',
      component: SellRequestsView,
      meta: { public: false },
    },
  ],
});

router.beforeEach((to: RouteLocationNormalized) => {
  const isPublic = Boolean(to.meta?.public);
  const authed = hasSession();

  if (!isPublic && !authed) {
    return { name: 'login', query: { redirect: to.fullPath } };
  }

  if (to.name === 'login' && authed) {
    return { name: 'home' };
  }

  return true;
});

export default router;

