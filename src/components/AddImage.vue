<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { addImages } from '../api/cardApi';

const MAX_IMAGES = 10;

const props = defineProps<{ cardId: number }>();

const emit = defineEmits<{
  (e: 'uploaded', count: number): void;
}>();

const selectedFiles = ref<File[]>([]);
const previewUrls = ref<string[]>([]);
const limitHint = ref('');
const fileError = ref('');
const isSubmitting = ref(false);

function clearPreviews() {
  for (const url of previewUrls.value) URL.revokeObjectURL(url);
  previewUrls.value = [];
}

function rebuildPreviews(files: File[]) {
  clearPreviews();
  previewUrls.value = files.map((f) => URL.createObjectURL(f));
}

function onFilesChanged(e: Event) {
  const input = e.target as HTMLInputElement;
  const picked = Array.from(input.files ?? []).filter((f) => f.type.startsWith('image/'));

  const combined = [...selectedFiles.value, ...picked];
  if (combined.length > MAX_IMAGES) {
    limitHint.value = `Можно загрузить не более ${MAX_IMAGES} фото. Лишние файлы не добавлены.`;
  } else {
    limitHint.value = '';
  }

  selectedFiles.value = combined.slice(0, MAX_IMAGES);
  rebuildPreviews(selectedFiles.value);
  fileError.value = '';
  input.value = '';
}

function removeFile(index: number) {
  selectedFiles.value = selectedFiles.value.filter((_, i) => i !== index);
  rebuildPreviews(selectedFiles.value);
  limitHint.value = '';
}

onBeforeUnmount(() => clearPreviews());

const canSubmit = computed(() => selectedFiles.value.length > 0 && !isSubmitting.value);

async function submit() {
  if (!selectedFiles.value.length) {
    fileError.value = 'Выберите хотя бы одно фото';
    return;
  }
  if (selectedFiles.value.length > MAX_IMAGES) {
    fileError.value = `Максимум ${MAX_IMAGES} фото`;
    return;
  }

  isSubmitting.value = true;
  try {
    const count = selectedFiles.value.length;
    await addImages(props.cardId, selectedFiles.value);
    selectedFiles.value = [];
    clearPreviews();
    emit('uploaded', count);
  } finally {
    isSubmitting.value = false;
  }
}
</script>

<template>
  <form class="cardForm" @submit.prevent="submit">
    <h2 class="title">Добавить фото к карточке #{{ cardId }}</h2>

    <label class="field">
      Фото (до {{ MAX_IMAGES }})
      <input
        class="input"
        type="file"
        accept="image/*"
        multiple
        :disabled="selectedFiles.length >= MAX_IMAGES || isSubmitting"
        @change="onFilesChanged"
      />
      <span class="hint muted">Можно выбрать несколько файлов за раз. Всего — не более {{ MAX_IMAGES }}.</span>
      <span v-if="limitHint" class="hint warn">{{ limitHint }}</span>
      <span v-if="fileError" class="error">{{ fileError }}</span>
    </label>

    <p v-if="selectedFiles.length" class="count">Выбрано: {{ selectedFiles.length }} / {{ MAX_IMAGES }}</p>

    <div v-if="previewUrls.length" class="previewGrid">
      <div v-for="(url, idx) in previewUrls" :key="idx" class="previewItem">
        <img class="preview" :src="url" :alt="selectedFiles[idx]?.name || 'preview'" />
        <button
          type="button"
          class="removeBtn"
          :disabled="isSubmitting"
          aria-label="Удалить фото"
          @click="removeFile(idx)"
        >
          ✕
        </button>
      </div>
    </div>

    <div class="actions">
      <button class="btn primary" type="submit" :disabled="!canSubmit">
        {{ isSubmitting ? 'Загрузка…' : `Загрузить (${selectedFiles.length})` }}
      </button>
    </div>
  </form>
</template>

<style scoped>
.cardForm {
  border: 1px solid var(--app-ui-panel-border, rgba(255, 255, 255, 0.08));
  background: var(--app-ui-panel-bg, rgba(255, 255, 255, 0.02));
  border-radius: 14px;
  padding: 16px;
  display: grid;
  gap: 14px;
}
.title {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
}
.field {
  display: grid;
  gap: 6px;
  font-weight: 700;
  font-size: 13px;
}
.input {
  border: 1px solid var(--app-ui-field-border, rgba(255, 255, 255, 0.12));
  background: var(--app-ui-field-bg, rgba(255, 255, 255, 0.03));
  color: inherit;
  border-radius: 10px;
  padding: 10px 12px;
  outline: none;
}
.hint {
  font-size: 12px;
  font-weight: 500;
}
.muted {
  opacity: 0.72;
}
.warn {
  color: #f59e0b;
}
.error {
  color: var(--app-ui-error, #ef4444);
  font-size: 13px;
}
.count {
  margin: 0;
  font-size: 13px;
  opacity: 0.85;
}
.previewGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
  gap: 10px;
}
.previewItem {
  position: relative;
}
.preview {
  width: 100%;
  height: 92px;
  object-fit: cover;
  border-radius: 10px;
  border: 1px solid var(--app-ui-divider, rgba(255, 255, 255, 0.08));
  display: block;
}
.removeBtn {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.65);
  color: #fff;
  cursor: pointer;
  font-size: 12px;
  line-height: 1;
}
.removeBtn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.actions {
  display: flex;
  justify-content: flex-end;
}
.btn {
  border: 1px solid var(--app-ui-field-border, rgba(255, 255, 255, 0.12));
  background: rgba(56, 189, 248, 0.18);
  color: inherit;
  border-radius: 10px;
  padding: 10px 14px;
  cursor: pointer;
  font-weight: 700;
}
.btn.primary {
  background: rgba(34, 197, 94, 0.16);
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
</style>
