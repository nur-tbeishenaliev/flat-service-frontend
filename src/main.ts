import './assets/main.css';

import { createApp } from 'vue';
import naive from 'naive-ui';
import App from './App.vue';
import router from './router';
import { AUTH_UNAUTHORIZED_EVENT } from './api/http';
import { hasSession } from './auth/session';

const app = createApp(App);
app.use(naive);
app.use(router);
app.mount('#app');

window.addEventListener(AUTH_UNAUTHORIZED_EVENT, () => {
  if (!hasSession()) {
    const redirect = router.currentRoute.value?.fullPath || '/';
    router.replace({ name: 'login', query: { redirect } });
  }
});

