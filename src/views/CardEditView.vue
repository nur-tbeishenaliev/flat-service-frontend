<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import router from '../router';
import UpdateCard from '../components/UpdateCard.vue';
import type { CardImageItem } from '../api/cards';
import type { CardRequestDto } from '../types/card.types';
import { getCurrentUser } from '../auth/currentUser';
import { loadCardEditDraft, loadCardEditImages, loadCardEditMeta } from '../utils/cardMappers';
import { isAdminUser } from '../utils/cardPermissions';

const route = useRoute();

const cardId = computed(() => Number(route.params.id));
const initialValues = ref<CardRequestDto | null>(null);
const initialImages = ref<CardImageItem[]>([]);
const ready = ref(false);

onMounted(() => {
  if (!Number.isFinite(cardId.value) || cardId.value <= 0) {
    router.replace({ name: 'cards' });
    return;
  }

  const draft = loadCardEditDraft(cardId.value);
  if (!draft) {
    router.replace({ name: 'cards' });
    return;
  }

  const user = getCurrentUser();
  const meta = loadCardEditMeta(cardId.value);
  const allowed =
    user &&
    (isAdminUser(user) || (meta?.createdByUserId != null && meta.createdByUserId === user.id));
  if (!allowed) {
    router.replace({ name: 'cards' });
    return;
  }

  initialValues.value = draft;
  initialImages.value = loadCardEditImages(cardId.value);
  ready.value = true;
});

function goBack() {
  router.push({ name: 'cards' });
}

function onUpdated() {
  router.push({ name: 'cards' });
}
</script>

<template>
  <section class="page">
    <header class="header">
      <button class="link" type="button" @click="goBack">← К объявлениям</button>
      <h1 class="title">Редактирование объявления #{{ cardId }}</h1>
    </header>

    <div v-if="!ready" class="muted">Загрузка…</div>

    <UpdateCard
      v-else-if="initialValues"
      :card-id="cardId"
      :initial-values="initialValues"
      :initial-images="initialImages"
      @updated="onUpdated"
    />
  </section>
</template>

<style scoped>
.page {
  max-width: var(--app-content-max, min(1680px, calc(100vw - 48px)));
  margin: 0 auto;
  padding: 24px 0;
  display: grid;
  gap: 16px;
}
.header {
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
.muted {
  opacity: 0.8;
}
</style>
