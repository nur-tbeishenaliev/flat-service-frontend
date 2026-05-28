<script setup lang="ts">
import { onMounted, watch } from 'vue';
import { useCardDictionarySelects } from '../composables/useCardDictionarySelects';
import type { CardDictionaryValuesDto } from '../types/card.types';

const props = defineProps<{
  initialDictionaryValues?: CardDictionaryValuesDto;
  error?: string;
}>();

const emit = defineEmits<{
  (e: 'update', value: CardDictionaryValuesDto): void;
}>();

const {
  selectedRootIds,
  selectedDistrictIds,
  selectedSeriesIds,
  stateId,
  dictionariesLoading,
  regionSelectOptions,
  districtSelectOptions,
  seriesSelectOptions,
  stateSelectOptions,
  buildCardDictionaryValues,
  applyDictionaryValues,
  loadDictionaries,
} = useCardDictionarySelects();

function emitCurrent() {
  emit('update', buildCardDictionaryValues());
}

watch([selectedRootIds, selectedDistrictIds, selectedSeriesIds, stateId], emitCurrent, { deep: true });

onMounted(async () => {
  await loadDictionaries();
  if (props.initialDictionaryValues && Object.keys(props.initialDictionaryValues).length > 0) {
    applyDictionaryValues(props.initialDictionaryValues);
  }
  emitCurrent();
});
</script>

<template>
  <fieldset class="fieldset">
    <legend>Локация и характеристики</legend>

    <p v-if="dictionariesLoading" class="hint muted">Загрузка словарей…</p>

    <p class="hint muted">Сначала выберите регионы, затем районы. Районы доступны только для выбранных регионов.</p>

    <div class="dictGrid">
      <label class="field">
        Регион
        <n-select
          v-model:value="selectedRootIds"
          multiple
          filterable
          clearable
          placeholder="Регионы"
          :options="regionSelectOptions"
          :disabled="dictionariesLoading"
          max-tag-count="responsive"
        />
      </label>

      <label class="field">
        Район
        <n-select
          v-model:value="selectedDistrictIds"
          multiple
          filterable
          clearable
          placeholder="Районы"
          :options="districtSelectOptions"
          :disabled="dictionariesLoading || districtSelectOptions.length === 0"
          max-tag-count="responsive"
        />
      </label>

      <label class="field">
        Серия
        <n-select
          v-model:value="selectedSeriesIds"
          multiple
          filterable
          clearable
          placeholder="Серии"
          :options="seriesSelectOptions"
          :disabled="dictionariesLoading"
          max-tag-count="responsive"
        />
      </label>

      <label class="field">
        Состояние
        <n-select
          v-model:value="stateId"
          clearable
          placeholder="Не выбрано"
          :options="stateSelectOptions"
          :disabled="dictionariesLoading"
        />
      </label>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
  </fieldset>
</template>

<style scoped>
.fieldset {
  border: 1px solid var(--app-ui-divider, rgba(255, 255, 255, 0.08));
  border-radius: 12px;
  padding: 12px;
  margin: 0;
}
.hint {
  margin: 0 0 10px;
  font-size: 12px;
  line-height: 1.4;
}
.muted {
  opacity: 0.72;
}
.dictGrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.field {
  display: grid;
  gap: 6px;
  font-weight: 700;
  font-size: 13px;
}
.error {
  margin: 8px 0 0;
  color: var(--app-ui-error, #ef4444);
  font-size: 13px;
}
@media (max-width: 900px) {
  .dictGrid {
    grid-template-columns: 1fr;
  }
}
</style>
