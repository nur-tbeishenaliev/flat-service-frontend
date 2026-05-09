<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import router from '../router';
import {
  createUser,
  deleteUser,
  searchUsers,
  updateUser,
  type ContactInfo,
  type PageResponse,
  type SortOrder,
  type UserListItem,
} from '../api/users';
import { getRoles, type Role } from '../api/roles';

type Mode = 'details' | 'create';

const username = ref('');
const loading = ref(false);
const page = ref(0);
const pageSize = ref(10);
const sortBy = ref<'id' | 'username'>('id');
const sortOrder = ref<SortOrder>('asc');

const result = ref<PageResponse<UserListItem> | null>(null);

const rows = computed(() => result.value?.content ?? []);
const totalPages = computed(() => result.value?.totalPages ?? 0);
const isFirst = computed(() => result.value?.first ?? true);
const isLast = computed(() => result.value?.last ?? true);

const drawerOpen = ref(false);
const drawerMode = ref<Mode>('details');
const selected = ref<UserListItem | null>(null);

const roles = ref<Role[]>([]);

const formUsername = ref('');
const formFirstName = ref('');
const formLastName = ref('');
const formRoleId = ref<number | null>(null);
const formContactInfoId = ref<number | null>(null);
const formPhoneNumber = ref('');
const formEmail = ref('');
const formOther = ref('');
const formLocked = ref(true);
const formPassword = ref('');

function openDetails(u: UserListItem) {
  drawerMode.value = 'details';
  selected.value = u;
  formUsername.value = u.username ?? '';
  formFirstName.value = u.firstName ?? '';
  formLastName.value = u.lastName ?? '';
  // Backend list item doesn't provide roleId; user must choose if updating.
  formRoleId.value = roles.value[0]?.id ?? null;
  formContactInfoId.value = u.contactInfo?.id ?? null;
  formPhoneNumber.value = u.contactInfo?.phoneNumber ?? '';
  formEmail.value = u.contactInfo?.email ?? '';
  formOther.value = u.contactInfo?.other ?? '';
  formLocked.value = Boolean(u.isAccountNonLocked);
  formPassword.value = '';
  drawerOpen.value = true;
}

function openCreate() {
  drawerMode.value = 'create';
  selected.value = null;
  formUsername.value = '';
  formFirstName.value = '';
  formLastName.value = '';
  formRoleId.value = roles.value[0]?.id ?? null;
  formContactInfoId.value = null;
  formPhoneNumber.value = '';
  formEmail.value = '';
  formOther.value = '';
  formLocked.value = true;
  formPassword.value = '';
  drawerOpen.value = true;
}

function closeDrawer() {
  drawerOpen.value = false;
}

async function fetchPage(nextPage = page.value) {
  loading.value = true;
  try {
    page.value = nextPage;
    const res = await searchUsers({
      username: username.value.trim() ? username.value.trim() : null,
      page: page.value,
      pageSize: pageSize.value,
      sortBy: sortBy.value,
      sortOrder: sortOrder.value,
    });
    if (!res.ok) return;
    result.value = (await res.json()) as PageResponse<UserListItem>;
  } finally {
    loading.value = false;
  }
}

async function onSearch() {
  await fetchPage(0);
}

async function ensureRolesLoaded() {
  if (roles.value.length > 0) return;
  const res = await getRoles();
  if (!res.ok) return;
  roles.value = (await res.json()) as Role[];
}

async function onDeleteUser(u: UserListItem) {
  const ok = window.confirm(`Удалить пользователя «${u.username}» (id ${u.id})?`);
  if (!ok) return;
  loading.value = true;
  try {
    const res = await deleteUser(u.id);
    if (!res.ok) return;
    await fetchPage(page.value);
  } finally {
    loading.value = false;
  }
}

async function onSave() {
  loading.value = true;
  try {
    const contactInfo: ContactInfo = {
      id: formContactInfoId.value ?? null,
      phoneNumber: formPhoneNumber.value.trim() || null,
      email: formEmail.value.trim() || null,
      other: formOther.value.trim() || null,
    };

    const payload = {
      ...(drawerMode.value === 'details' ? { id: selected.value!.id } : {}),
      username: formUsername.value.trim(),
      firstName: formFirstName.value.trim() || null,
      lastName: formLastName.value.trim() || null,
      roleId: Number(formRoleId.value ?? 0),
      contactInfo,
      isAccountNonLocked: formLocked.value,
      ...(formPassword.value ? { password: formPassword.value } : {}),
    };

    const res =
      drawerMode.value === 'create'
        ? await createUser(payload)
        : await updateUser(payload);

    if (!res.ok) return;
    closeDrawer();
    await fetchPage(page.value);
  } finally {
    loading.value = false;
  }
}

onMounted(() => {
  // Load first page on enter.
  void onSearch();
});
</script>

<template>
  <section class="page">
    <header class="header">
      <div class="titleWrap">
        <button class="link" type="button" @click="router.push({ name: 'home' })">← Home</button>
        <h1 class="title">Users</h1>
      </div>
      <button class="button" type="button" @click="openCreate">Create user</button>
    </header>

    <form class="filters" @submit.prevent="onSearch">
      <label class="field">
        Username
        <input class="input" v-model.trim="username" placeholder="username" />
      </label>

      <label class="field">
        Page size
        <select class="input" v-model.number="pageSize" @change="fetchPage(0)">
          <option :value="5">5</option>
          <option :value="10">10</option>
          <option :value="20">20</option>
          <option :value="50">50</option>
        </select>
      </label>

      <label class="field">
        Sort by
        <select class="input" v-model="sortBy" @change="fetchPage(0)">
          <option value="id">id</option>
          <option value="username">username</option>
        </select>
      </label>

      <label class="field">
        Order
        <select class="input" v-model="sortOrder" @change="fetchPage(0)">
          <option value="asc">asc</option>
          <option value="desc">desc</option>
        </select>
      </label>

      <button class="button" type="submit" :disabled="loading">Search</button>
    </form>

    <div class="card">
      <div class="tableHeader">
        <div class="pager">
          <button class="button button-secondary" type="button" :disabled="loading || isFirst" @click="fetchPage(page - 1)">
            Prev
          </button>
          <span class="muted">Page {{ result?.number ?? 0 + 1 }} / {{ totalPages || 1 }}</span>
          <button class="button button-secondary" type="button" :disabled="loading || isLast" @click="fetchPage(page + 1)">
            Next
          </button>
        </div>
        <span class="muted">Total: {{ result?.totalElements ?? 0 }}</span>
      </div>

      <div class="tableWrap">
        <table class="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Username</th>
              <th>Role</th>
              <th>First name</th>
              <th>Last name</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in rows" :key="u.id">
              <td class="mono">{{ u.id }}</td>
              <td>{{ u.username }}</td>
              <td>{{ u.roleDescription }}</td>
              <td>{{ u.firstName }}</td>
              <td>{{ u.lastName }}</td>
              <td class="right actionsCell">
                <button class="button button-secondary" type="button" @click="openDetails(u)">Детали</button>
                <button class="button button-danger" type="button" :disabled="loading" @click="onDeleteUser(u)">
                  Удалить
                </button>
              </td>
            </tr>
            <tr v-if="!loading && rows.length === 0">
              <td class="muted" colspan="6">Нет данных</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="drawerOpen" class="overlay" @click.self="closeDrawer">
      <div class="drawer">
        <header class="drawerHeader">
          <h2 class="drawerTitle">
            {{ drawerMode === 'create' ? 'Create user' : `User #${selected?.id}` }}
          </h2>
          <button class="iconBtn" type="button" @click="closeDrawer">✕</button>
        </header>

        <div class="drawerBody">
          <label class="field">
            Username
            <input class="input" v-model="formUsername" />
          </label>

          <label class="field">
            Role
            <select class="input" v-model.number="formRoleId" @focus="ensureRolesLoaded">
              <option v-for="r in roles" :key="r.id" :value="r.id">{{ r.description }}</option>
            </select>
          </label>

          <div class="grid2">
            <label class="field">
              First name
              <input class="input" v-model="formFirstName" />
            </label>
            <label class="field">
              Last name
              <input class="input" v-model="formLastName" />
            </label>
          </div>

          <label class="field">
            Phone
            <input class="input" v-model="formPhoneNumber" placeholder="+996..." />
          </label>

          <label class="field">
            Email
            <input class="input" v-model="formEmail" placeholder="user@example.com" />
          </label>

          <label class="field">
            Other contact info
            <input class="input" v-model="formOther" />
          </label>

          <label class="check">
            <input type="checkbox" v-model="formLocked" />
            Account non locked
          </label>

          <label class="field">
            Password <span class="muted">(required for create)</span>
            <input
              class="input"
              v-model="formPassword"
              type="password"
              :autocomplete="drawerMode === 'create' ? 'new-password' : 'current-password'"
            />
          </label>
        </div>

        <footer class="drawerFooter">
          <button class="button button-secondary" type="button" @click="closeDrawer">Cancel</button>
          <button
            class="button"
            type="button"
            :disabled="
              loading ||
              !formUsername.trim() ||
              formRoleId === null ||
              (drawerMode === 'create' && !formPassword)
            "
            @click="onSave"
          >
            {{ loading ? 'Saving…' : 'Save' }}
          </button>
        </footer>
      </div>
    </div>
  </section>
</template>

<style scoped>
.page {
  max-width: 1100px;
  margin: 0 auto;
  padding: 24px;
}
.header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: center;
  margin-bottom: 14px;
}
.titleWrap {
  display: grid;
  gap: 6px;
}
.title {
  margin: 0;
  font-size: 22px;
  font-weight: 800;
}
.link {
  background: transparent;
  border: none;
  color: inherit;
  opacity: 0.85;
  cursor: pointer;
  padding: 0;
  text-align: left;
}
.filters {
  display: grid;
  grid-template-columns: 1fr 140px 160px 120px auto;
  gap: 12px;
  align-items: end;
  margin-bottom: 14px;
}
.field {
  display: grid;
  gap: 6px;
  font-weight: 700;
}
.input {
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: inherit;
  border-radius: 12px;
  padding: 10px 12px;
  outline: none;
}
.input select,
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
.card {
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.04);
  border-radius: 12px;
  padding: 12px;
}
.tableHeader {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
}
.pager {
  display: flex;
  align-items: center;
  gap: 10px;
}
.muted {
  opacity: 0.8;
}
.tableWrap {
  overflow: auto;
}
.table {
  width: 100%;
  border-collapse: collapse;
}
th,
td {
  padding: 10px 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  text-align: left;
}
th {
  font-size: 12px;
  opacity: 0.8;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.right {
  text-align: right;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;
}
.button {
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(56, 189, 248, 0.18);
  color: inherit;
  border-radius: 10px;
  padding: 10px 12px;
  cursor: pointer;
  font-weight: 700;
  white-space: nowrap;
}
.button:hover:enabled {
  background: rgba(56, 189, 248, 0.26);
}
.button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.button-secondary {
  background: rgba(255, 255, 255, 0.06);
}
.button-secondary:hover:enabled {
  background: rgba(255, 255, 255, 0.1);
}
.actionsCell {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
}
.button-danger {
  background: rgba(239, 68, 68, 0.2);
  border-color: rgba(239, 68, 68, 0.45);
}
.button-danger:hover:enabled {
  background: rgba(239, 68, 68, 0.32);
}

.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: grid;
  place-items: center;
  padding: 16px;
  z-index: 9998;
}
.drawer {
  width: min(640px, 100%);
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(20, 20, 24, 0.96);
  box-shadow: 0 14px 50px rgba(0, 0, 0, 0.5);
}
.drawerHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 14px 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.drawerTitle {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
}
.iconBtn {
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(255, 255, 255, 0.06);
  color: inherit;
  border-radius: 10px;
  padding: 8px 10px;
  cursor: pointer;
}
.drawerBody {
  padding: 14px;
  display: grid;
  gap: 12px;
}
.grid2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.check {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 700;
}
.drawerFooter {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 14px 14px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

@media (max-width: 900px) {
  .filters {
    grid-template-columns: 1fr 1fr;
  }
}
</style>

