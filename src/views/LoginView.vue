<script setup lang="ts">
import { ref } from 'vue';
import { useRoute } from 'vue-router';
import router from '../router';
import { login } from '../services/authService';

const route = useRoute();
const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/flat-service';

const loginValue = ref('');
const passwordValue = ref('');
const loading = ref(false);
const error = ref('');

async function onLogin() {
  error.value = '';
  loading.value = true;

  try {
    const result = await login({ username: loginValue.value, password: passwordValue.value });
    if (!result.ok) {
      // Show only backend-provided message (no hardcoded frontend fallback).
      error.value = result.message;
      return;
    }

    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/';
    await router.replace(redirect);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <section class="page">
    <div class="card">
      <h1 class="title">Вход</h1>

      <form class="form" @submit.prevent="onLogin">
        <label class="label">
          Логин
          <input class="input" v-model.trim="loginValue" autocomplete="username" inputmode="email" />
        </label>

        <label class="label">
          Пароль
          <input class="input" v-model="passwordValue" type="password" autocomplete="current-password" />
        </label>

        <button class="button" type="submit" :disabled="loading || !loginValue || !passwordValue">
          {{ loading ? 'Вход…' : 'Вход' }}
        </button>
      </form>

      <p v-if="error" class="error">{{ error }}</p>
      <button class="link" type="button" @click="router.push({ name: 'register' })">Регистрация нового пользователя</button>
    </div>
  </section>
</template>

<style scoped>
.page {
  min-height: calc(100vh - 64px);
  display: grid;
  place-items: center;
  padding: 24px;
}
.card {
  width: min(720px, 100%);
  border: 1px solid var(--app-ui-panel-border);
  background: var(--app-ui-panel-bg);
  border-radius: 14px;
  padding: 20px;
}
.title {
  margin: 0 0 8px;
  font-size: 24px;
  font-weight: 800;
}
.subtitle {
  margin: 0 0 16px;
  opacity: 0.85;
  line-height: 1.45;
}
.form {
  display: grid;
  gap: 12px;
}
.label {
  display: grid;
  gap: 6px;
  font-weight: 700;
}
.input {
  border: 1px solid var(--app-ui-field-border);
  background: var(--app-ui-field-bg);
  color: inherit;
  border-radius: 12px;
  padding: 12px 14px;
  outline: none;
}
.input:focus {
  border-color: rgba(56, 189, 248, 0.65);
  box-shadow: 0 0 0 4px rgba(56, 189, 248, 0.12);
}
.button {
  width: 100%;
  border: 1px solid var(--app-ui-field-border);
  background: rgba(56, 189, 248, 0.18);
  color: inherit;
  border-radius: 12px;
  padding: 12px 14px;
  cursor: pointer;
  font-weight: 700;
}
.button:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}
.button:hover:enabled {
  background: rgba(56, 189, 248, 0.26);
}
.error {
  margin: 12px 0 0;
  color: var(--app-ui-error);
}
.link {
  margin-top: 10px;
  width: 100%;
  border: none;
  background: transparent;
  color: inherit;
  opacity: 0.85;
  text-align: center;
  cursor: pointer;
  padding: 8px 0 0;
}
.link:hover {
  opacity: 1;
  text-decoration: underline;
}
.hint {
  margin: 12px 0 0;
  opacity: 0.75;
  font-size: 12px;
}
code {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;
}
</style>

