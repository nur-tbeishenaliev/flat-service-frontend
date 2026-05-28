<script setup lang="ts">
import router from '../router';
import CreateCard from '../components/CreateCard.vue';

function goBack() {
  router.push({ name: 'cards' });
}

function onCreated() {
  router.push({ name: 'cards' });
}
</script>

<template>
  <section class="page">
    <header class="header">
      <button class="link" type="button" @click="goBack">← К объявлениям</button>
      <h1 class="title">Новое объявление</h1>
    </header>

    <CreateCard @created="onCreated" />
  </section>
</template>

<style scoped>
.page {
  max-width: var(--app-content-max, min(1680px, calc(100vw - 48px)));
  margin: 0 auto;
  padding: 24px 0;
}
.header {
  display: grid;
  gap: 6px;
  margin-bottom: 16px;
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
</style>
