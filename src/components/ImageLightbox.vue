<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { cardImageUrl } from '../utils/cardImageUrl';

export type LightboxImage = {
  id: number;
  fileName: string;
  /** Для локальных превью (форма создания). */
  src?: string;
};

const open = defineModel<boolean>('open', { default: false });

const props = withDefaults(
  defineProps<{
    images: LightboxImage[];
    initialIndex?: number;
    title?: string;
  }>(),
  {
    initialIndex: 0,
    title: 'Просмотр фото',
  },
);

const currentIndex = ref(0);
const loadFailed = ref(false);

const hasImages = computed(() => props.images.length > 0);
const canNavigate = computed(() => props.images.length > 1);

const currentImage = computed(() => props.images[currentIndex.value]);
const currentSrc = computed(() => {
  const img = currentImage.value;
  if (!img) return '';
  return img.src ?? cardImageUrl(img);
});

watch(
  () => props.initialIndex,
  (idx) => {
    if (typeof idx === 'number') currentIndex.value = idx;
  },
);

watch(open, (isOpen) => {
  if (!isOpen) return;
  currentIndex.value = props.initialIndex ?? 0;
  loadFailed.value = false;
});

watch(currentIndex, () => {
  loadFailed.value = false;
});

function close() {
  open.value = false;
}

function prev() {
  const n = props.images.length;
  if (n <= 1) return;
  currentIndex.value = (currentIndex.value - 1 + n) % n;
}

function next() {
  const n = props.images.length;
  if (n <= 1) return;
  currentIndex.value = (currentIndex.value + 1) % n;
}

function onKeydown(e: KeyboardEvent) {
  if (!open.value) return;
  if (e.key === 'Escape') close();
  if (e.key === 'ArrowLeft') prev();
  if (e.key === 'ArrowRight') next();
}

onMounted(() => window.addEventListener('keydown', onKeydown));
onUnmounted(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <Teleport to="body">
    <div v-if="open && hasImages" class="overlay" role="dialog" aria-modal="true" @click.self="close">
      <div class="lightbox">
        <header class="header">
          <div class="headerText">
            <h3 class="title">{{ title }}</h3>
            <p v-if="currentImage" class="meta">
              {{ currentImage.fileName }} · {{ currentIndex + 1 }} / {{ images.length }}
            </p>
          </div>
          <button type="button" class="iconBtn" aria-label="Закрыть" @click="close">✕</button>
        </header>

        <div class="stage">
          <button
            v-if="canNavigate"
            type="button"
            class="navBtn navBtnLeft"
            aria-label="Предыдущее фото"
            @click="prev"
          >
            ‹
          </button>

          <div class="viewport">
            <div v-if="loadFailed" class="placeholder">Не удалось загрузить изображение</div>
            <img
              v-else
              :key="currentSrc"
              class="fullImg"
              :src="currentSrc"
              :alt="currentImage?.fileName || 'Фото'"
              @error="loadFailed = true"
            />
          </div>

          <button
            v-if="canNavigate"
            type="button"
            class="navBtn navBtnRight"
            aria-label="Следующее фото"
            @click="next"
          >
            ›
          </button>
        </div>

        <footer v-if="canNavigate" class="footer">
          <button type="button" class="footerBtn" @click="prev">‹ Назад</button>
          <button type="button" class="footerBtn" @click="next">Вперёд ›</button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 10002;
  background: rgba(0, 0, 0, 0.82);
  display: grid;
  place-items: center;
  padding: 16px;
}
.lightbox {
  width: min(960px, 100%);
  max-height: min(92vh, 900px);
  display: flex;
  flex-direction: column;
  border-radius: 14px;
  border: 1px solid var(--app-ui-modal-border, rgba(255, 255, 255, 0.12));
  background: var(--app-ui-modal-bg, #1a1a1a);
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.55);
  overflow: hidden;
}
.header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--app-ui-modal-header-border, rgba(255, 255, 255, 0.1));
}
.headerText {
  min-width: 0;
}
.title {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
}
.meta {
  margin: 4px 0 0;
  font-size: 12px;
  opacity: 0.75;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.iconBtn {
  flex-shrink: 0;
  border: 1px solid var(--app-ui-field-border, rgba(255, 255, 255, 0.12));
  background: var(--app-ui-field-bg, rgba(255, 255, 255, 0.06));
  color: inherit;
  border-radius: 10px;
  padding: 8px 12px;
  cursor: pointer;
}
.stage {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: min(70vh, 560px);
  padding: 12px 48px;
  background: rgba(0, 0, 0, 0.25);
}
.viewport {
  flex: 1 1 auto;
  width: 100%;
  height: 100%;
  min-height: min(65vh, 520px);
  display: grid;
  place-items: center;
}
.fullImg {
  max-width: 100%;
  max-height: min(65vh, 520px);
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 8px;
}
.placeholder {
  padding: 24px;
  font-weight: 700;
  opacity: 0.7;
}
.navBtn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 40px;
  height: 40px;
  border: 1px solid var(--app-ui-field-border, rgba(255, 255, 255, 0.2));
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.45);
  color: inherit;
  font-size: 24px;
  line-height: 1;
  cursor: pointer;
}
.navBtnLeft {
  left: 8px;
}
.navBtnRight {
  right: 8px;
}
.footer {
  display: flex;
  justify-content: center;
  gap: 12px;
  padding: 10px 14px 14px;
  border-top: 1px solid var(--app-ui-modal-header-border, rgba(255, 255, 255, 0.1));
}
.footerBtn {
  border: 1px solid var(--app-ui-field-border, rgba(255, 255, 255, 0.12));
  background: var(--app-ui-secondary-btn-bg, rgba(255, 255, 255, 0.06));
  color: inherit;
  border-radius: 10px;
  padding: 8px 14px;
  cursor: pointer;
  font-weight: 700;
}
</style>
