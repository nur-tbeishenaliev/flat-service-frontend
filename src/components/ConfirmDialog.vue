<script setup lang="ts">
const open = defineModel<boolean>('open', { default: false });

defineProps<{
  message: string;
  title?: string;
  confirmLabel?: string;
  cancelLabel?: string;
}>();

const emit = defineEmits<{
  (e: 'confirm'): void;
  (e: 'cancel'): void;
}>();

function onCancel() {
  open.value = false;
  emit('cancel');
}

function onConfirm() {
  open.value = false;
  emit('confirm');
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="overlay" role="dialog" aria-modal="true" @click.self="onCancel">
      <div class="dialog">
        <h3 v-if="title" class="dialogTitle">{{ title }}</h3>
        <p class="dialogMessage">{{ message }}</p>
        <div class="dialogActions">
          <button type="button" class="btn btnSecondary" @click="onCancel">
            {{ cancelLabel ?? 'Отмена' }}
          </button>
          <button type="button" class="btn btnDanger" @click="onConfirm">
            {{ confirmLabel ?? 'Удалить' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 10001;
  background: rgba(0, 0, 0, 0.5);
  display: grid;
  place-items: center;
  padding: 16px;
}
.dialog {
  width: min(420px, 100%);
  border-radius: 14px;
  border: 1px solid var(--app-ui-modal-border, rgba(255, 255, 255, 0.12));
  background: var(--app-ui-modal-bg, #1e1e1e);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
  padding: 18px 20px;
  display: grid;
  gap: 16px;
}
.dialogTitle {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
}
.dialogMessage {
  margin: 0;
  font-size: 14px;
  line-height: 1.45;
}
.dialogActions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  flex-wrap: wrap;
}
.btn {
  border: 1px solid var(--app-ui-field-border, rgba(255, 255, 255, 0.12));
  border-radius: 10px;
  padding: 10px 16px;
  cursor: pointer;
  font-weight: 700;
  color: inherit;
}
.btnSecondary {
  background: var(--app-ui-secondary-btn-bg, rgba(255, 255, 255, 0.06));
}
.btnDanger {
  background: rgba(239, 68, 68, 0.2);
  border-color: rgba(239, 68, 68, 0.45);
}
.btnDanger:hover {
  background: rgba(239, 68, 68, 0.32);
}
</style>
