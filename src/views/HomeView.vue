<script setup lang="ts">
import { computed } from 'vue';
import { getCurrentUser } from '../auth/currentUser';
import { clearSession } from '../auth/session';
import router from '../router';
import { isAdminUser } from '../utils/cardPermissions';

const showUsersLink = computed(() => isAdminUser(getCurrentUser()));
</script>

<template>
  <section class="page">
    <header class="header">
      <h1 class="title">База строительных объектов</h1>
      <button
        class="button button-secondary"
        type="button"
        @click="
          () => {
            clearSession();
            router.replace({ name: 'login' });
          }
        "
      >
        Выйти
      </button>
    </header>

    <div class="card">
      <p class="muted">
        Приложение в котором хранятся строительные объекты.
      </p>

      <div class="actions">
        <button v-if="showUsersLink" class="button" type="button" @click="router.push({ name: 'users' })">
          Пользователи
        </button>
        <button class="button" type="button" @click="router.push({ name: 'cards' })">Объявления</button>
        <button class="button" type="button" @click="router.push({ name: 'buy-requests' })">Заявки на покупку</button>
        <button class="button" type="button" @click="router.push({ name: 'sell-requests' })">Заявки на продажу</button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.page {
  max-width: var(--app-content-max, min(1680px, calc(100vw - 48px)));
  margin: 0 auto;
  padding: 24px 0;
}
.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 16px;
}
.title {
  font-size: 22px;
  font-weight: 700;
  margin: 0;
}
.card {
  border: 1px solid var(--app-ui-panel-border);
  background: var(--app-ui-panel-bg);
  border-radius: 12px;
  padding: 16px;
}
.muted {
  margin: 0;
  opacity: 0.8;
}
.actions {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}
.button {
  border: 1px solid var(--app-ui-field-border);
  background: var(--app-ui-secondary-btn-bg);
  color: inherit;
  border-radius: 10px;
  padding: 10px 12px;
  cursor: pointer;
}
.button:hover {
  background: var(--app-ui-button-ghost-hover);
}
.button-secondary {
  opacity: 0.9;
}
</style>

