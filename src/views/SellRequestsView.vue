<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import router from '../router';
import {
  createSellRequest,
  deleteSellRequest,
  getSellRequest,
  parseSellRequest,
  parseSellRequestPage,
  searchSellRequests,
  updateSellRequest,
} from '../api/sellRequest';
import { searchUsers, type PageResponse as UsersPageResponse, type UserListItem } from '../api/users';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import type { SellRequestDto, SellRequestCreateDto, PageResponse } from '../types/sellRequest.types';
import { SellRequestStatusLabels, type ObjectStatus } from '../types/sellRequest.types';
import {
  formatDateTime,
  formatUserLabel,
  formatUserUsername,
  statusBadgeTone,
  statusLabel,
} from '../utils/buyRequestDisplay';

const STATUS_FILTER_OPTIONS: { value: ObjectStatus; label: string }[] = (
  Object.entries(SellRequestStatusLabels) as [ObjectStatus, string][]
).map(([value, label]) => ({ value, label }));

const PAGE_SIZE_OPTIONS = [10, 20, 50] as const;

const keyWord = ref('');
const statusFilter = ref<string | null>(null);
const page = ref(0);
const pageSize = ref<number>(20);
const sortBy = ref('createdAt');
const sortDir = ref<'asc' | 'desc'>('desc');

const loading = ref(false);
const errorMessage = ref('');
const result = ref<PageResponse<SellRequestDto> | null>(null);

const rows = computed(() => result.value?.content ?? []);
const totalPages = computed(() => result.value?.totalPages ?? 0);
const isFirst = computed(() => result.value?.first ?? true);
const isLast = computed(() => result.value?.last ?? true);

const modalOpen = ref(false);
const modalMode = ref<'create' | 'edit'>('create');
const editingRow = ref<SellRequestDto | null>(null);

const formDescription = ref('');
const formStatus = ref<ObjectStatus>('ACTIVE');
const formUserForProcessId = ref<number | null>(null);
const formSaving = ref(false);
const formError = ref('');

const users = ref<UserListItem[]>([]);
const usersLoading = ref(false);
const userPickerOpen = ref(false);
const userSearchQuery = ref('');
const selectedAssigneeUsername = ref<string | null>(null);
const userPickerRoot = ref<HTMLElement | null>(null);
let userSearchDebounceTimer: number | undefined;

const assigneeDisplayLabel = computed(() => {
  const id = formUserForProcessId.value;
  if (id == null) return null;
  const fromList = users.value.find((u) => u.id === id);
  if (fromList) return fromList.username;
  if (selectedAssigneeUsername.value) return selectedAssigneeUsername.value;
  return `ID ${id}`;
});

const detailOpen = ref(false);
const detailRequest = ref<SellRequestDto | null>(null);
const detailLoading = ref(false);
const detailError = ref('');

const deleteOpen = ref(false);
const deleteTarget = ref<SellRequestDto | null>(null);
const deleteLoading = ref(false);

const successToast = ref('');
const successVisible = ref(false);
let successTimer: number | undefined;
let searchDebounceTimer: number | undefined;

const skeletonRows = Array.from({ length: 6 }, (_, i) => i);

function showSuccess(message: string) {
  successToast.value = message;
  successVisible.value = true;
  if (successTimer) window.clearTimeout(successTimer);
  successTimer = window.setTimeout(() => {
    successVisible.value = false;
  }, 3500);
}

async function fetchPage(nextPage = page.value) {
  loading.value = true;
  errorMessage.value = '';
  try {
    page.value = nextPage;
    const res = await searchSellRequests({
      keyWord: keyWord.value.trim() || null,
      status: statusFilter.value,
      sortBy: sortBy.value,
      sortDir: sortDir.value,
      page: page.value,
      size: pageSize.value,
    });
    const data = await parseSellRequestPage(res);
    if (!data) {
      const msg = (res as Response & { __apiErrorMessage?: string }).__apiErrorMessage;
      errorMessage.value = msg || `Не удалось загрузить заявки (${res.status})`;
      result.value = null;
      return;
    }
    result.value = data;
  } catch {
    errorMessage.value = 'Ошибка сети при загрузке заявок';
    result.value = null;
  } finally {
    loading.value = false;
  }
}

function scheduleSearch(resetPage = true) {
  if (searchDebounceTimer) window.clearTimeout(searchDebounceTimer);
  searchDebounceTimer = window.setTimeout(() => {
    void fetchPage(resetPage ? 0 : page.value);
  }, 400);
}

function resetFilters() {
  keyWord.value = '';
  statusFilter.value = null;
  page.value = 0;
  void fetchPage(0);
}

async function loadUsers(username: string | null = null) {
  usersLoading.value = true;
  try {
    const res = await searchUsers({
      username: username?.trim() || null,
      page: 0,
      pageSize: 50,
      sortBy: 'id',
      sortOrder: 'asc',
    });
    if (!res.ok) return;
    const data = (await res.json()) as UsersPageResponse<UserListItem>;
    users.value = data.content ?? [];
  } finally {
    usersLoading.value = false;
  }
}

function scheduleUserSearch(query: string) {
  if (userSearchDebounceTimer) window.clearTimeout(userSearchDebounceTimer);
  userSearchDebounceTimer = window.setTimeout(() => {
    void loadUsers(query);
  }, 300);
}

function onUserPickerSearchInput() {
  scheduleUserSearch(userSearchQuery.value);
}

function onDocumentPointerDown(event: PointerEvent) {
  if (!userPickerOpen.value) return;
  const root = userPickerRoot.value;
  if (root && !root.contains(event.target as Node)) {
    userPickerOpen.value = false;
  }
}

function toggleUserPicker() {
  userPickerOpen.value = !userPickerOpen.value;
  if (userPickerOpen.value && users.value.length === 0) {
    void loadUsers(userSearchQuery.value.trim() || null);
  }
}

function selectAssignee(user: UserListItem) {
  formUserForProcessId.value = user.id;
  selectedAssigneeUsername.value = user.username;
  userPickerOpen.value = false;
}

function clearAssignee() {
  formUserForProcessId.value = null;
  selectedAssigneeUsername.value = null;
}

function openCreate() {
  modalMode.value = 'create';
  editingRow.value = null;
  formDescription.value = '';
  formStatus.value = 'ACTIVE';
  formUserForProcessId.value = null;
  selectedAssigneeUsername.value = null;
  userSearchQuery.value = '';
  userPickerOpen.value = false;
  formError.value = '';
  modalOpen.value = true;
  void loadUsers(null);
}

function openEdit(row: SellRequestDto) {
  modalMode.value = 'edit';
  editingRow.value = row;
  formDescription.value = row.description ?? '';
  formStatus.value = (row.status as ObjectStatus) || 'ACTIVE';
  formUserForProcessId.value = row.userForProcess?.id ?? null;
  selectedAssigneeUsername.value = row.userForProcess?.username?.trim() || null;
  userSearchQuery.value = '';
  userPickerOpen.value = false;
  formError.value = '';
  modalOpen.value = true;
  void loadUsers(null);
}

function closeModal() {
  modalOpen.value = false;
  userPickerOpen.value = false;
}

async function openDetails(row: SellRequestDto) {
  detailOpen.value = true;
  detailRequest.value = row;
  detailError.value = '';
  detailLoading.value = true;
  try {
    const res = await getSellRequest(row.id);
    const data = await parseSellRequest(res);
    if (data) {
      detailRequest.value = data;
    } else {
      const msg = (res as Response & { __apiErrorMessage?: string }).__apiErrorMessage;
      detailError.value = msg || `Не удалось загрузить заявку (${res.status})`;
    }
  } catch {
    detailError.value = 'Ошибка сети при загрузке заявки';
  } finally {
    detailLoading.value = false;
  }
}

function closeDetails() {
  detailOpen.value = false;
  detailRequest.value = null;
  detailError.value = '';
}

function openEditFromDetail() {
  const row = detailRequest.value;
  if (!row) return;
  closeDetails();
  openEdit(row);
}

function openDeleteFromDetail() {
  const row = detailRequest.value;
  if (!row) return;
  openDelete(row);
}

function buildPayload(): SellRequestCreateDto | null {
  const description = formDescription.value.trim();
  if (!description) {
    formError.value = 'Укажите описание';
    return null;
  }
  if (!formStatus.value) {
    formError.value = 'Выберите статус';
    return null;
  }
  formError.value = '';
  const payload: SellRequestCreateDto = {
    description,
    status: formStatus.value,
  };
  const assigneeId = formUserForProcessId.value;
  if (assigneeId != null) {
    payload.userForProcess = assigneeId;
  } else if (modalMode.value === 'edit') {
    payload.userForProcess = null;
  }
  return payload;
}

async function onSave() {
  const payload = buildPayload();
  if (!payload) return;

  formSaving.value = true;
  try {
    const res =
      modalMode.value === 'create'
        ? await createSellRequest(payload)
        : await updateSellRequest(editingRow.value!.id, { ...payload, id: editingRow.value!.id });

    if (!res.ok) {
      const msg = (res as Response & { __apiErrorMessage?: string }).__apiErrorMessage;
      formError.value = msg || `Ошибка сохранения (${res.status})`;
      return;
    }

    closeModal();
    showSuccess(modalMode.value === 'create' ? 'Заявка создана' : 'Заявка обновлена');
    await fetchPage(page.value);
  } finally {
    formSaving.value = false;
  }
}

function openDelete(row: SellRequestDto) {
  deleteTarget.value = row;
  deleteOpen.value = true;
}

function closeDelete() {
  deleteOpen.value = false;
  deleteTarget.value = null;
}

async function onConfirmDelete() {
  if (!deleteTarget.value) return;
  const deletedId = deleteTarget.value.id;
  deleteLoading.value = true;
  try {
    const res = await deleteSellRequest(deletedId);
    if (!res.ok) return;
    closeDelete();
    if (detailRequest.value?.id === deletedId) closeDetails();
    showSuccess('Заявка удалена');
    await fetchPage(page.value);
  } finally {
    deleteLoading.value = false;
  }
}

function onRowClick(row: SellRequestDto, event: MouseEvent) {
  const target = event.target as HTMLElement | null;
  if (target?.closest('button, a, input, select, textarea, label')) return;
  void openDetails(row);
}

function onEscape(e: KeyboardEvent) {
  if (e.key !== 'Escape') return;
  if (deleteOpen.value) {
    closeDelete();
    return;
  }
  if (userPickerOpen.value) {
    userPickerOpen.value = false;
    return;
  }
  if (modalOpen.value) {
    closeModal();
    return;
  }
  if (detailOpen.value) closeDetails();
}

watch(keyWord, () => scheduleSearch(true));
watch(statusFilter, () => void fetchPage(0));
watch(pageSize, () => void fetchPage(0));

watch(userPickerOpen, (open) => {
  if (open) {
    document.addEventListener('pointerdown', onDocumentPointerDown);
  } else {
    document.removeEventListener('pointerdown', onDocumentPointerDown);
  }
});

onMounted(() => {
  window.addEventListener('keydown', onEscape);
  void fetchPage(0);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onEscape);
  document.removeEventListener('pointerdown', onDocumentPointerDown);
  if (searchDebounceTimer) window.clearTimeout(searchDebounceTimer);
  if (userSearchDebounceTimer) window.clearTimeout(userSearchDebounceTimer);
  if (successTimer) window.clearTimeout(successTimer);
});
</script>

<template>
  <section class="page">
    <div v-if="successVisible" class="successToast" role="status">{{ successToast }}</div>

    <header class="header">
      <div class="titleWrap">
        <button class="link" type="button" @click="router.push({ name: 'home' })">← Главная</button>
        <h1 class="title">Заявки на продажу</h1>
      </div>
      <button class="button" type="button" @click="openCreate">Новая заявка</button>
    </header>

    <div class="toolbar card">
      <label class="field grow">
        Поиск по описанию
        <input v-model="keyWord" class="input" type="search" placeholder="Ключевое слово…" autocomplete="off" />
      </label>

      <label class="field">
        Статус
        <select v-model="statusFilter" class="input">
          <option :value="null">Все</option>
          <option v-for="opt in STATUS_FILTER_OPTIONS" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </option>
        </select>
      </label>

      <button class="button buttonSecondary" type="button" :disabled="loading" @click="resetFilters">Сбросить</button>
    </div>

    <div v-if="errorMessage" class="errorBanner" role="alert">{{ errorMessage }}</div>

    <div class="card tableCard">
      <div class="tableHeader">
        <div class="pager">
          <button class="button buttonSecondary" type="button" :disabled="loading || isFirst" @click="fetchPage(page - 1)">
            Назад
          </button>
          <span class="muted">Стр. {{ (result?.number ?? 0) + 1 }} / {{ totalPages || 1 }}</span>
          <button class="button buttonSecondary" type="button" :disabled="loading || isLast" @click="fetchPage(page + 1)">
            Вперёд
          </button>
        </div>
        <label class="field inline">
          На странице
          <select v-model.number="pageSize" class="input compact">
            <option v-for="n in PAGE_SIZE_OPTIONS" :key="n" :value="n">{{ n }}</option>
          </select>
        </label>
        <span class="muted">Всего: {{ result?.totalElements ?? 0 }}</span>
      </div>

      <div class="tableWrap">
        <table class="table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Описание</th>
              <th>Статус</th>
              <th>Исполнитель</th>
              <th>Создано</th>
              <th>Обновлено</th>
              <th class="actionsCol"></th>
            </tr>
          </thead>
          <tbody v-if="loading">
            <tr v-for="i in skeletonRows" :key="`sk-${i}`" class="skeletonRow">
              <td colspan="7"><div class="skeletonBar" /></td>
            </tr>
          </tbody>
          <tbody v-else>
            <tr
              v-for="row in rows"
              :key="row.id"
              class="dataRow"
              tabindex="0"
              @click="onRowClick(row, $event)"
              @keydown.enter.prevent="openDetails(row)"
            >
              <td class="mono">{{ row.id }}</td>
              <td class="descCell" :title="row.description">{{ row.description }}</td>
              <td>
                <span class="badge" :class="`badge--${statusBadgeTone(row.status)}`">
                  {{ statusLabel(row.status) }}
                </span>
              </td>
              <td>{{ formatUserUsername(row.userForProcess) }}</td>
              <td class="dateCell">{{ formatDateTime(row.createdAt) }}</td>
              <td class="dateCell">{{ formatDateTime(row.updatedAt) }}</td>
              <td class="actionsCol">
                <button
                  class="iconBtn"
                  type="button"
                  title="Детально"
                  aria-label="Детально"
                  @click.stop="openDetails(row)"
                >
                  👁
                </button>
                <button
                  class="iconBtn"
                  type="button"
                  title="Редактировать"
                  aria-label="Редактировать"
                  @click.stop="openEdit(row)"
                >
                  ✎
                </button>
                <button
                  class="iconBtn iconBtnDanger"
                  type="button"
                  title="Удалить"
                  aria-label="Удалить"
                  :disabled="deleteLoading"
                  @click.stop="openDelete(row)"
                >
                  🗑
                </button>
              </td>
            </tr>
            <tr v-if="rows.length === 0">
              <td colspan="7">
                <div class="emptyState">
                  <div class="emptyArt" aria-hidden="true">📋</div>
                  <p class="emptyTitle">Заявки не найдены</p>
                  <p class="emptyHint muted">Измените фильтры или создайте новую заявку</p>
                  <button class="button" type="button" @click="openCreate">Новая заявка</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-if="detailOpen" class="overlay" role="dialog" aria-modal="true" @click.self="closeDetails">
      <div class="detailModal">
        <header class="detailHeader">
          <div class="detailTitleWrap">
            <h2 class="detailTitle">Заявка #{{ detailRequest?.id ?? '…' }}</h2>
            <span
              v-if="detailRequest"
              class="badge"
              :class="`badge--${statusBadgeTone(detailRequest.status)}`"
            >
              {{ statusLabel(detailRequest.status) }}
            </span>
          </div>
          <button class="iconBtn" type="button" aria-label="Закрыть" @click="closeDetails">✕</button>
        </header>

        <div class="detailScroll">
          <p v-if="detailLoading" class="detailLoading muted">Загрузка…</p>
          <p v-else-if="detailError" class="formError" role="alert">{{ detailError }}</p>

          <template v-else-if="detailRequest">
            <section class="detailSection">
              <h3 class="detailSectionTitle">Описание</h3>
              <p class="detailDescription">{{ detailRequest.description || '—' }}</p>
            </section>

            <section class="detailSection">
              <h3 class="detailSectionTitle">Основное</h3>
              <dl class="detailDl">
                <dt>ID</dt>
                <dd class="mono">{{ detailRequest.id }}</dd>
                <dt>Статус</dt>
                <dd>{{ statusLabel(detailRequest.status) }}</dd>
                <dt>Исполнитель</dt>
                <dd>{{ formatUserUsername(detailRequest.userForProcess) }}</dd>
                <dt>Создано</dt>
                <dd>{{ formatDateTime(detailRequest.createdAt) }}</dd>
                <dt>Обновлено</dt>
                <dd>{{ formatDateTime(detailRequest.updatedAt) }}</dd>
              </dl>
            </section>

            <section v-if="detailRequest.userForProcess" class="detailSection">
              <h3 class="detailSectionTitle">Исполнитель</h3>
              <dl class="detailDl">
                <dt>ID</dt>
                <dd class="mono">{{ detailRequest.userForProcess.id }}</dd>
                <dt>Логин</dt>
                <dd>{{ detailRequest.userForProcess.username || '—' }}</dd>
                <dt>ФИО</dt>
                <dd>{{ formatUserLabel(detailRequest.userForProcess) }}</dd>
              </dl>
            </section>

            <section v-if="detailRequest.createdBy" class="detailSection">
              <h3 class="detailSectionTitle">Создал</h3>
              <dl class="detailDl">
                <dt>ID</dt>
                <dd class="mono">{{ detailRequest.createdBy.id }}</dd>
                <dt>Логин</dt>
                <dd>{{ detailRequest.createdBy.username || '—' }}</dd>
                <dt>ФИО</dt>
                <dd>{{ formatUserLabel(detailRequest.createdBy) }}</dd>
              </dl>
            </section>
          </template>
        </div>

        <footer class="detailFooter">
          <button class="button buttonSecondary" type="button" @click="closeDetails">Закрыть</button>
          <button
            class="button buttonDanger"
            type="button"
            :disabled="!detailRequest || deleteLoading"
            @click="openDeleteFromDetail"
          >
            Удалить
          </button>
          <button class="button" type="button" :disabled="!detailRequest" @click="openEditFromDetail">
            Изменить
          </button>
        </footer>
      </div>
    </div>

    <div v-if="modalOpen" class="overlay" role="dialog" aria-modal="true" @click.self="closeModal">
      <div class="modal">
        <header class="modalHeader">
          <h2 class="modalTitle">
            {{ modalMode === 'create' ? 'Новая заявка' : `Заявка #${editingRow?.id}` }}
          </h2>
          <button class="iconBtn" type="button" aria-label="Закрыть" @click="closeModal">✕</button>
        </header>

        <div class="modalBody" :class="{ modalBodyPickerOpen: userPickerOpen }">
          <p v-if="formError" class="formError" role="alert">{{ formError }}</p>

          <label class="field">
            Описание <span class="req">*</span>
            <textarea
              v-model="formDescription"
              class="input textarea"
              rows="4"
              placeholder="Опишите заявку…"
              required
            />
          </label>

          <label class="field">
            Статус <span class="req">*</span>
            <select v-model="formStatus" class="input" required>
              <option v-for="opt in STATUS_FILTER_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </label>

          <div ref="userPickerRoot" class="field userPickerField">
            <span class="fieldLabel">Исполнитель</span>
            <div class="userPicker">
              <button
                type="button"
                class="input userPickerTrigger"
                :class="{ userPickerTriggerOpen: userPickerOpen }"
                aria-haspopup="listbox"
                :aria-expanded="userPickerOpen"
                @click="toggleUserPicker"
              >
                <span :class="{ userPickerPlaceholder: !assigneeDisplayLabel }">
                  {{ assigneeDisplayLabel || 'Выберите пользователя' }}
                </span>
                <span class="userPickerChevron" aria-hidden="true">▾</span>
              </button>
              <button
                v-if="formUserForProcessId != null"
                type="button"
                class="userPickerClear"
                aria-label="Очистить исполнителя"
                @click.stop="clearAssignee"
              >
                ✕
              </button>

              <div v-if="userPickerOpen" class="userPickerPanel" role="listbox">
                <input
                  v-model="userSearchQuery"
                  class="input userPickerSearch"
                  type="search"
                  placeholder="Поиск по username…"
                  autocomplete="off"
                  @input="onUserPickerSearchInput"
                />
                <p v-if="usersLoading" class="userPickerHint">Загрузка…</p>
                <ul v-else class="userPickerList">
                  <li
                    v-for="u in users"
                    :key="u.id"
                    role="option"
                    :class="{ userPickerOptionSelected: u.id === formUserForProcessId }"
                    @click="selectAssignee(u)"
                  >
                    {{ u.username }}
                  </li>
                  <li v-if="users.length === 0" class="userPickerEmpty">Пользователи не найдены</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        <footer class="modalFooter">
          <button class="button buttonSecondary" type="button" @click="closeModal">Отмена</button>
          <button
            class="button"
            type="button"
            :disabled="formSaving || !formDescription.trim()"
            @click="onSave"
          >
            {{ formSaving ? 'Сохранение…' : 'Сохранить' }}
          </button>
        </footer>
      </div>
    </div>

    <ConfirmDialog
      v-model:open="deleteOpen"
      title="Удалить заявку?"
      :message="
        deleteTarget
          ? `Удалить заявку #${deleteTarget.id}? Это действие нельзя отменить.`
          : ''
      "
      confirm-label="Удалить"
      @confirm="onConfirmDelete"
      @cancel="closeDelete"
    />
  </section>
</template>

<style scoped>
.page {
  max-width: var(--app-content-max, min(1680px, calc(100vw - 48px)));
  margin: 0 auto;
  padding: 24px 16px;
}
.successToast {
  position: fixed;
  left: 50%;
  top: 18px;
  transform: translateX(-50%);
  z-index: 10002;
  padding: 12px 16px;
  border-radius: 12px;
  border: 1px solid rgba(34, 197, 94, 0.45);
  background: rgba(22, 101, 52, 0.92);
  color: #ecfdf5;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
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
.card {
  border: 1px solid var(--app-ui-panel-border);
  background: var(--app-ui-panel-bg);
  border-radius: 12px;
  padding: 12px 14px;
}
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: end;
  margin-bottom: 12px;
}
.grow {
  flex: 1 1 220px;
}
.field {
  display: grid;
  gap: 6px;
  font-weight: 700;
  font-size: 13px;
}
.fieldLabel {
  font-weight: 700;
  font-size: 13px;
}
.field.inline {
  grid-auto-flow: column;
  align-items: center;
  gap: 8px;
}
.input {
  border: 1px solid var(--app-ui-field-border);
  background: var(--app-ui-field-bg);
  color: inherit;
  border-radius: 10px;
  padding: 10px 12px;
  outline: none;
  font: inherit;
}
.input.compact {
  padding: 8px 10px;
  min-width: 72px;
}
.input:focus {
  border-color: rgba(56, 189, 248, 0.65);
  box-shadow: 0 0 0 4px rgba(56, 189, 248, 0.12);
}
.textarea {
  resize: vertical;
  min-height: 96px;
}
.button {
  border: 1px solid var(--app-ui-field-border);
  background: rgba(56, 189, 248, 0.18);
  color: inherit;
  border-radius: 10px;
  padding: 10px 14px;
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
.buttonSecondary {
  background: var(--app-ui-secondary-btn-bg);
}
.buttonSecondary:hover:enabled {
  background: var(--app-ui-button-ghost-hover);
}
.errorBanner {
  margin-bottom: 12px;
  padding: 12px 14px;
  border-radius: 10px;
  border: 1px solid rgba(239, 68, 68, 0.45);
  background: rgba(239, 68, 68, 0.12);
  color: inherit;
}
.tableCard {
  padding-top: 10px;
}
.tableHeader {
  display: flex;
  flex-wrap: wrap;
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
  border-bottom: 1px solid var(--app-ui-divider);
  text-align: left;
  vertical-align: middle;
}
th {
  font-size: 12px;
  opacity: 0.8;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
.descCell {
  max-width: 320px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.dateCell {
  white-space: nowrap;
  font-size: 13px;
}
.dataRow {
  cursor: pointer;
}
.dataRow:hover {
  background: var(--app-ui-button-ghost-hover, rgba(255, 255, 255, 0.04));
}
.dataRow:focus-visible {
  outline: 2px solid rgba(56, 189, 248, 0.55);
  outline-offset: -2px;
}
.actionsCol {
  width: 120px;
  text-align: right;
  white-space: nowrap;
}
.badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  border: 1px solid transparent;
}
.badge--amber {
  background: rgba(245, 158, 11, 0.18);
  border-color: rgba(245, 158, 11, 0.45);
  color: #fbbf24;
}
.badge--blue {
  background: rgba(59, 130, 246, 0.18);
  border-color: rgba(59, 130, 246, 0.45);
  color: #93c5fd;
}
.badge--green {
  background: rgba(34, 197, 94, 0.18);
  border-color: rgba(34, 197, 94, 0.45);
  color: #86efac;
}
.badge--red {
  background: rgba(239, 68, 68, 0.18);
  border-color: rgba(239, 68, 68, 0.45);
  color: #fca5a5;
}
.badge--gray {
  background: rgba(148, 163, 184, 0.15);
  border-color: rgba(148, 163, 184, 0.4);
  color: #cbd5e1;
}
.badge--neutral {
  background: var(--app-ui-secondary-btn-bg);
  border-color: var(--app-ui-field-border);
}
.iconBtn {
  border: 1px solid var(--app-ui-field-border);
  background: var(--app-ui-field-bg);
  color: inherit;
  border-radius: 8px;
  width: 34px;
  height: 34px;
  cursor: pointer;
  margin-left: 4px;
}
.iconBtn:hover:enabled {
  background: var(--app-ui-button-ghost-hover);
}
.iconBtnDanger:hover:enabled {
  background: rgba(239, 68, 68, 0.2);
  border-color: rgba(239, 68, 68, 0.45);
}
.skeletonRow td {
  padding: 12px 10px;
}
.skeletonBar {
  height: 14px;
  border-radius: 6px;
  background: linear-gradient(
    90deg,
    var(--app-ui-secondary-btn-bg) 25%,
    var(--app-ui-button-ghost-hover) 50%,
    var(--app-ui-secondary-btn-bg) 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.2s ease-in-out infinite;
}
@keyframes shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}
.emptyState {
  text-align: center;
  padding: 36px 16px;
}
.emptyArt {
  font-size: 48px;
  line-height: 1;
  margin-bottom: 8px;
}
.emptyTitle {
  margin: 0 0 6px;
  font-size: 18px;
  font-weight: 800;
}
.emptyHint {
  margin: 0 0 14px;
}
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: grid;
  place-items: center;
  padding: 16px;
  z-index: 9998;
}
.modal {
  width: min(520px, 100%);
  border-radius: 14px;
  border: 1px solid var(--app-ui-modal-border);
  background: var(--app-ui-modal-bg);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
  overflow: visible;
}
.modalHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px 10px;
  border-bottom: 1px solid var(--app-ui-divider);
}
.modalTitle {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
}
.modalBody {
  padding: 14px 16px;
  display: grid;
  gap: 12px;
  overflow: visible;
}
.modalBodyPickerOpen {
  padding-bottom: 250px;
}
.modalFooter {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 12px 16px 16px;
  border-top: 1px solid var(--app-ui-modal-header-border);
}
.formError {
  margin: 0;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.35);
  font-size: 13px;
}
.req {
  color: #f87171;
}
.userPickerField {
  position: relative;
  z-index: 2;
}
.userPicker {
  position: relative;
  display: flex;
  align-items: stretch;
  gap: 6px;
}
.userPickerTrigger {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  text-align: left;
  cursor: pointer;
}
.userPickerTriggerOpen {
  border-color: rgba(56, 189, 248, 0.65);
  box-shadow: 0 0 0 4px rgba(56, 189, 248, 0.12);
}
.userPickerPlaceholder {
  opacity: 0.55;
}
.userPickerChevron {
  opacity: 0.7;
  font-size: 12px;
}
.userPickerClear {
  flex: 0 0 auto;
  width: 42px;
  border: 1px solid var(--app-ui-field-border);
  background: var(--app-ui-field-bg);
  color: inherit;
  border-radius: 10px;
  cursor: pointer;
}
.userPickerClear:hover {
  background: var(--app-ui-button-ghost-hover);
}
.userPickerPanel {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 6px);
  z-index: 20;
  border: 1px solid var(--app-ui-field-border);
  border-radius: 10px;
  background: var(--app-ui-modal-bg, #1e1e1e);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
  padding: 8px;
  display: grid;
  gap: 8px;
}
.userPickerSearch {
  width: 100%;
}
.userPickerHint,
.userPickerEmpty {
  margin: 0;
  padding: 8px 10px;
  font-size: 13px;
  opacity: 0.75;
}
.userPickerList {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 220px;
  overflow-y: auto;
}
.userPickerList li {
  padding: 9px 10px;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
}
.userPickerList li:hover {
  background: var(--app-ui-button-ghost-hover);
}
.userPickerOptionSelected {
  background: rgba(56, 189, 248, 0.16);
}
.detailModal {
  width: min(640px, 100%);
  max-height: min(90vh, 800px);
  display: flex;
  flex-direction: column;
  border-radius: 14px;
  border: 1px solid var(--app-ui-modal-border);
  background: var(--app-ui-modal-bg);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
}
.detailHeader {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--app-ui-divider);
}
.detailTitleWrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
}
.detailTitle {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
}
.detailScroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 14px 16px;
  display: grid;
  gap: 14px;
}
.detailLoading {
  margin: 0;
  padding: 8px 0;
}
.detailSection {
  padding-bottom: 4px;
}
.detailSectionTitle {
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 800;
  opacity: 0.95;
}
.detailDescription {
  margin: 0;
  white-space: pre-wrap;
  line-height: 1.5;
  font-size: 14px;
}
.detailDl {
  display: grid;
  grid-template-columns: minmax(120px, 34%) 1fr;
  gap: 8px 14px;
  margin: 0;
  font-size: 14px;
}
.detailDl dt {
  margin: 0;
  font-weight: 700;
  opacity: 0.65;
}
.detailDl dd {
  margin: 0;
  word-break: break-word;
}
.detailFooter {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 10px;
  padding: 12px 16px 16px;
  border-top: 1px solid var(--app-ui-modal-header-border);
}
.buttonDanger {
  background: rgba(239, 68, 68, 0.2);
  border-color: rgba(239, 68, 68, 0.45);
}
.buttonDanger:hover:enabled {
  background: rgba(239, 68, 68, 0.32);
}

@media (max-width: 900px) {
  .toolbar {
    flex-direction: column;
    align-items: stretch;
  }
  .descCell {
    max-width: 180px;
  }
}
</style>
