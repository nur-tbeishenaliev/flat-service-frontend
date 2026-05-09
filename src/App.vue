<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { API_ERROR_EVENT } from './api/http';

const toastMessage = ref('');
const toastVisible = ref(false);
let hideTimer: number | undefined;

function showToast(message: string) {
  toastMessage.value = message;
  toastVisible.value = true;
  if (hideTimer) window.clearTimeout(hideTimer);
  hideTimer = window.setTimeout(() => {
    toastVisible.value = false;
  }, 4000);
}

function onApiError(event: Event) {
  const ce = event as CustomEvent<{ status?: number; message?: string }>;
  if (typeof ce.detail?.message === 'string' && ce.detail.message.trim()) {
    showToast(ce.detail.message);
  }
}

onMounted(() => {
  window.addEventListener(API_ERROR_EVENT, onApiError);
});

onBeforeUnmount(() => {
  window.removeEventListener(API_ERROR_EVENT, onApiError);
  if (hideTimer) window.clearTimeout(hideTimer);
});
</script>

<template>
  <main class="app">
    <div v-if="toastVisible" class="toast" role="status" aria-live="polite">
      {{ toastMessage }}
    </div>
    <RouterView />
  </main>
</template>

<style scoped>
.app {
  min-height: 100vh;
}

.toast {
  position: fixed;
  left: 50%;
  top: 18px;
  transform: translateX(-50%);
  max-width: min(720px, calc(100vw - 24px));
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid rgba(255, 255, 255, 0.14);
  background: rgba(20, 20, 24, 0.96);
  color: rgba(255, 255, 255, 0.92);
  box-shadow:
    0 10px 30px rgba(0, 0, 0, 0.35),
    0 2px 10px rgba(0, 0, 0, 0.22);
  z-index: 9999;
}
</style>
