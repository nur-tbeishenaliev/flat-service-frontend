<script setup lang="ts">
import { computed, ref } from 'vue';
import { deleteCard } from '../api/cardApi';
import ConfirmDialog from './ConfirmDialog.vue';

const props = defineProps<{ cardId: number }>();

const emit = defineEmits<{
  (e: 'deleted', cardId: number): void;
}>();

const loading = ref(false);
const confirmOpen = ref(false);

const label = computed(() => (loading.value ? 'Удаление…' : 'Удалить'));
const confirmMessage = computed(() => `Удалить карточку #${props.cardId}?`);

function openConfirm() {
  if (loading.value) return;
  confirmOpen.value = true;
}

async function confirmDelete() {
  loading.value = true;
  try {
    await deleteCard(props.cardId);
    emit('deleted', props.cardId);
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <button class="btn danger" type="button" :disabled="loading" @click="openConfirm">
    {{ label }}
  </button>

  <ConfirmDialog v-model:open="confirmOpen" :message="confirmMessage" @confirm="confirmDelete" />
</template>

<style scoped>
.btn {
  border: 1px solid var(--app-ui-field-border, rgba(255, 255, 255, 0.12));
  background: rgba(239, 68, 68, 0.16);
  color: inherit;
  border-radius: 10px;
  padding: 10px 14px;
  cursor: pointer;
  font-weight: 700;
}
.btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
</style>
