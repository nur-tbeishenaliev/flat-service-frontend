<script setup lang="ts">
import { ref } from 'vue';
import router from '../router';
import { registerUser } from '../api/users';
import { getRoles, type Role } from '../api/roles';

const username = ref('');
const password = ref('');
const firstName = ref('');
const lastName = ref('');
const roleId = ref<number | null>(null);
const roles = ref<Role[]>([]);
const phoneNumber = ref('');
const email = ref('');
const other = ref('');

const loading = ref(false);

async function onRegister() {
  loading.value = true;
  try {
    const res = await registerUser({
      username: username.value.trim(),
      password: password.value,
      firstName: firstName.value.trim() || null,
      lastName: lastName.value.trim() || null,
      roleId: Number(roleId.value ?? 0),
      contactInfo: {
        phoneNumber: phoneNumber.value.trim() || null,
        email: email.value.trim() || null,
        other: other.value.trim() || null,
      },
    });

    if (!res.ok) return;
    await router.replace({ name: 'login' });
  } finally {
    loading.value = false;
  }
}

async function ensureRolesLoaded() {
  if (roles.value.length > 0) return;
  const res = await getRoles();
  if (!res.ok) return;
  roles.value = (await res.json()) as Role[];
  roleId.value = roles.value[0]?.id ?? null;
}
</script>

<template>
  <section class="page">
    <div class="card">
      <h1 class="title">Регистрация</h1>

      <form class="form" @submit.prevent="onRegister">
        <label class="label">
          Username
          <input class="input" v-model.trim="username" autocomplete="username" required/>
        </label>

        <label class="label">
          Password
          <input class="input" v-model="password" type="password" autocomplete="new-password" required/>
        </label>

        <div class="grid2">
          <label class="label">
            First name
            <input class="input" v-model.trim="firstName" required/>
          </label>
          <label class="label">
            Last name
            <input class="input" v-model.trim="lastName" required/>
          </label>
        </div>

        <label class="label">
          Role
          <select class="input" v-model.number="roleId" @focus="ensureRolesLoaded" required>
            <option v-for="r in roles" :key="r.id" :value="r.id">{{ r.description }}</option>
          </select>
        </label>

        <label class="label">
          Phone number
          <input class="input" v-model.trim="phoneNumber" />
        </label>

        <label class="label">
          Email
          <input class="input" v-model.trim="email" type="email" autocomplete="email" />
        </label>

        <label class="label">
          Other
          <input class="input" v-model.trim="other" />
        </label>

        <div class="actions">
          <button class="button button-secondary" type="button" @click="router.push({ name: 'login' })">Back</button>
          <button class="button" type="submit" :disabled="loading || !username || !password || roleId === null">
            {{ loading ? 'Saving…' : 'Register' }}
          </button>
        </div>
      </form>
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
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.04);
  border-radius: 14px;
  padding: 20px;
}
.title {
  margin: 0 0 12px;
  font-size: 24px;
  font-weight: 800;
}
.form {
  display: grid;
  gap: 12px;
}
.grid2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.label {
  display: grid;
  gap: 6px;
  font-weight: 700;
}
.input {
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: inherit;
  border-radius: 12px;
  padding: 12px 14px;
  outline: none;
}
select.input {
  color-scheme: dark;
}
select.input option {
  background-color: #0f1116;
  color: #f3f4f6;
}
.input:focus {
  border-color: rgba(56, 189, 248, 0.65);
  box-shadow: 0 0 0 4px rgba(56, 189, 248, 0.12);
}
.actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 6px;
}
.button {
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(56, 189, 248, 0.18);
  color: inherit;
  border-radius: 12px;
  padding: 12px 14px;
  cursor: pointer;
  font-weight: 700;
}
.button-secondary {
  background: rgba(255, 255, 255, 0.06);
}
.button:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}
@media (max-width: 720px) {
  .grid2 {
    grid-template-columns: 1fr;
  }
  .actions {
    flex-direction: column;
  }
}
</style>

