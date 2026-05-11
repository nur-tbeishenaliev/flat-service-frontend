<script setup lang="ts">
import { NConfigProvider, darkTheme } from 'naive-ui';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { API_ERROR_EVENT } from './api/http';

const toastMessage = ref('');
const toastVisible = ref(false);
let hideTimer: number | undefined;

const prefersDark = ref(false);
let colorSchemeMql: MediaQueryList | null = null;

function syncOsTheme() {
  prefersDark.value = window.matchMedia('(prefers-color-scheme: dark)').matches;
}

const naiveTheme = computed(() => (prefersDark.value ? darkTheme : null));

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
  syncOsTheme();
  colorSchemeMql = window.matchMedia('(prefers-color-scheme: dark)');
  colorSchemeMql.addEventListener('change', syncOsTheme);
  window.addEventListener(API_ERROR_EVENT, onApiError);
});

onBeforeUnmount(() => {
  colorSchemeMql?.removeEventListener('change', syncOsTheme);
  window.removeEventListener(API_ERROR_EVENT, onApiError);
  if (hideTimer) window.clearTimeout(hideTimer);
});
</script>

<template>
  <n-config-provider :theme="naiveTheme">
    <main class="app">
      <div v-if="toastVisible" class="toast" role="status" aria-live="polite">
        {{ toastMessage }}
      </div>
      <RouterView />
    </main>
  </n-config-provider>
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
  max-width: min(960px, calc(100vw - 24px));
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--app-toast-border);
  background: var(--app-toast-bg);
  color: var(--app-toast-text);
  box-shadow: var(--app-toast-shadow);
  z-index: 9999;
}
</style>
