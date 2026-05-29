<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { addImage, deleteImage, fetchCardImages } from '../api/cardApi';
import type { CardImageItem } from '../api/cards';
import { saveCardEditImages } from '../utils/cardMappers';
import { cardImageUrl } from '../utils/cardImageUrl';
import ConfirmDialog from './ConfirmDialog.vue';
import ImageLightbox from './ImageLightbox.vue';

const MAX_IMAGES = 10;

const props = defineProps<{
  cardId: number;
  initialImages: CardImageItem[];
}>();

const images = ref<CardImageItem[]>([...props.initialImages]);
const limitHint = ref('');
const busy = ref(false);
const loadFailed = ref<Record<number, boolean>>({});
const deleteConfirmOpen = ref(false);
const imageToDelete = ref<CardImageItem | null>(null);

const deleteConfirmMessage = computed(() =>
  imageToDelete.value ? `Удалить фото «${imageToDelete.value.fileName}»?` : '',
);

const lightboxOpen = ref(false);
const lightboxIndex = ref(0);

function openLightbox(index: number) {
  const img = images.value[index];
  if (!img || loadFailed.value[img.id]) return;
  lightboxIndex.value = index;
  lightboxOpen.value = true;
}

const canAddMore = computed(() => images.value.length < MAX_IMAGES && !busy.value);

watch(
  () => props.initialImages,
  (next) => {
    images.value = [...next];
  },
);

function persistImages() {
  saveCardEditImages(props.cardId, images.value);
}

async function refreshFromServer() {
  const fromServer = await fetchCardImages(props.cardId);
  if (fromServer.length > 0 || images.value.length === 0) {
    images.value = fromServer;
    persistImages();
  }
}

async function onPickFile(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';

  if (!file?.type.startsWith('image/')) return;

  if (images.value.length >= MAX_IMAGES) {
    limitHint.value = `Максимум ${MAX_IMAGES} фото`;
    return;
  }

  limitHint.value = '';
  busy.value = true;
  try {
    await addImage(props.cardId, file);
    await refreshFromServer();
  } finally {
    busy.value = false;
  }
}

function requestDeleteImage(image: CardImageItem) {
  if (busy.value) return;
  imageToDelete.value = image;
  deleteConfirmOpen.value = true;
}

function cancelDeleteImage() {
  imageToDelete.value = null;
}

async function confirmDeleteImage() {
  const image = imageToDelete.value;
  imageToDelete.value = null;
  if (!image) return;

  busy.value = true;
  try {
    await deleteImage(props.cardId, image.id);
    images.value = images.value.filter((img) => img.id !== image.id);
    delete loadFailed.value[image.id];
    persistImages();
    await refreshFromServer();
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <fieldset class="fieldset">
    <legend>Фотографии ({{ images.length }} / {{ MAX_IMAGES }})</legend>

    <p class="hint muted">Выберите один файл — он сразу загрузится на сервер. Удаление — кнопка ✕ на фото.</p>
    <p v-if="limitHint" class="hint warn">{{ limitHint }}</p>
    <p v-if="busy" class="hint muted">Загрузка…</p>

    <div v-if="images.length" class="imageGrid">
      <div v-for="(img, idx) in images" :key="img.id" class="imageTile">
        <div
          class="imageViewport"
          :class="{ imageViewportZoom: !loadFailed[img.id] }"
          role="button"
          :tabindex="loadFailed[img.id] ? undefined : 0"
          title="Открыть фото"
          @click="openLightbox(idx)"
          @keydown.enter.prevent="openLightbox(idx)"
          @keydown.space.prevent="openLightbox(idx)"
        >
          <div v-if="loadFailed[img.id]" class="imagePlaceholder">Ошибка</div>
          <img
            v-else
            class="imageImg"
            :src="cardImageUrl(img)"
            :alt="img.fileName"
            loading="lazy"
            @error="loadFailed[img.id] = true"
          />
          <button
            type="button"
            class="deleteOnPhoto"
            :disabled="busy"
            aria-label="Удалить фото"
            title="Удалить"
            @click.stop="requestDeleteImage(img)"
          >
            ✕
          </button>
        </div>
        <span class="imageName" :title="img.fileName">{{ img.fileName }}</span>
      </div>
    </div>

    <p v-else class="empty muted">Нет загруженных фото</p>

    <label class="addRow">
      <span class="addLabel">Добавить фото</span>
      <input
        class="input"
        type="file"
        accept="image/*"
        :disabled="!canAddMore"
        @change="onPickFile"
      />
    </label>

    <ConfirmDialog
      v-model:open="deleteConfirmOpen"
      :message="deleteConfirmMessage"
      @confirm="confirmDeleteImage"
      @cancel="cancelDeleteImage"
    />

    <ImageLightbox v-model:open="lightboxOpen" :images="images" :initial-index="lightboxIndex" title="Фото объявления" />
  </fieldset>
</template>

<style scoped>
.fieldset {
  border: 1px solid var(--app-ui-divider, rgba(255, 255, 255, 0.08));
  border-radius: 12px;
  padding: 12px;
  margin: 0;
  display: grid;
  gap: 12px;
}
.hint {
  margin: 0;
  font-size: 12px;
  font-weight: 500;
}
.muted {
  opacity: 0.72;
}
.warn {
  color: #f59e0b;
}
.empty {
  margin: 0;
  font-size: 13px;
}
.imageGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
}
.imageTile {
  display: grid;
  gap: 6px;
  min-width: 0;
}
.imageViewport {
  position: relative;
  aspect-ratio: 4 / 3;
  border-radius: 10px;
  overflow: hidden;
  border: 1px solid var(--app-ui-divider, rgba(255, 255, 255, 0.08));
  background: var(--app-ui-slider-bg, rgba(0, 0, 0, 0.2));
}
.imageViewportZoom {
  cursor: zoom-in;
}
.imageViewportZoom:focus-visible {
  outline: 2px solid rgba(56, 189, 248, 0.65);
  outline-offset: 2px;
}
.imageImg {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.imagePlaceholder {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
  opacity: 0.7;
}
.deleteOnPhoto {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 8px;
  background: rgba(239, 68, 68, 0.92);
  color: #fff;
  font-size: 14px;
  line-height: 1;
  cursor: pointer;
  font-weight: 700;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
}
.deleteOnPhoto:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.imageName {
  font-size: 11px;
  opacity: 0.75;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.addRow {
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
}
</style>
