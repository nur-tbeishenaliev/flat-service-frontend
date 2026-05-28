import { computed, ref, watch } from 'vue';
import { getRegionDictionary, getSeriesDictionary, getStateDictionary, type DictionaryTreeNode } from '../api/dictionary';
import type { CardDictionaryValuesDto } from '../types/card.types';

export function useCardDictionarySelects() {
  const regionTree = ref<DictionaryTreeNode[]>([]);
  const states = ref<DictionaryTreeNode[]>([]);
  const seriesList = ref<DictionaryTreeNode[]>([]);

  const selectedRootIds = ref<number[]>([]);
  const selectedDistrictIds = ref<number[]>([]);
  const selectedSeriesIds = ref<number[]>([]);
  const stateId = ref<number | null>(null);

  const dictionariesLoading = ref(false);

  /** Районы только внутри выбранных регионов (как на странице поиска). */
  const districtOptions = computed(() => {
    const out: DictionaryTreeNode[] = [];
    for (const root of regionTree.value) {
      if (!selectedRootIds.value.includes(root.id)) continue;
      for (const ch of root.children ?? []) {
        out.push(ch);
      }
    }
    return out;
  });

  const regionSelectOptions = computed(() => regionTree.value.map((r) => ({ label: r.name, value: r.id })));
  const districtSelectOptions = computed(() => districtOptions.value.map((d) => ({ label: d.name, value: d.id })));
  const seriesSelectOptions = computed(() => seriesList.value.map((s) => ({ label: s.name, value: s.id })));
  const stateSelectOptions = computed(() => states.value.map((st) => ({ label: st.name, value: st.id })));

  watch(
    selectedRootIds,
    () => {
      const allow = new Set(districtOptions.value.map((d) => d.id));
      selectedDistrictIds.value = selectedDistrictIds.value.filter((id) => allow.has(id));
    },
    { deep: true },
  );

  function findTreeNode(id: number): DictionaryTreeNode | undefined {
    for (const r of regionTree.value) {
      if (r.id === id) return r;
      for (const ch of r.children ?? []) {
        if (ch.id === id) return ch;
      }
    }
    return undefined;
  }

  /** Для CardRequestDto: одно значение на тип словаря (первое выбранное). */
  function buildCardDictionaryValues(): CardDictionaryValuesDto {
    const out: CardDictionaryValuesDto = {};

    for (const rid of selectedRootIds.value) {
      const node = regionTree.value.find((r) => r.id === rid);
      if (node) {
        const t = node.type || 'REGION';
        if (!out[t]) out[t] = { id: node.id, name: node.name };
      }
    }

    for (const did of selectedDistrictIds.value) {
      const node = findTreeNode(did);
      if (node) {
        const t = node.type || 'DISTRICT';
        if (!out[t]) out[t] = { id: node.id, name: node.name };
      }
    }

    if (stateId.value !== null) {
      const st = states.value.find((s) => s.id === stateId.value);
      if (st) out.STATE = { id: st.id, name: st.name };
    }

    for (const sid of selectedSeriesIds.value) {
      const s = seriesList.value.find((x) => x.id === sid);
      if (s && !out.SERIES) out.SERIES = { id: s.id, name: s.name };
    }

    return out;
  }

  function applyDictionaryValues(dv: CardDictionaryValuesDto) {
    selectedRootIds.value = [];
    selectedDistrictIds.value = [];
    selectedSeriesIds.value = [];
    stateId.value = null;

    for (const val of Object.values(dv)) {
      if (!val?.id) continue;

      if (regionTree.value.some((r) => r.id === val.id)) {
        if (!selectedRootIds.value.includes(val.id)) selectedRootIds.value.push(val.id);
        continue;
      }

      const districtNode = findTreeNode(val.id);
      if (districtNode && !regionTree.value.some((r) => r.id === val.id)) {
        if (!selectedDistrictIds.value.includes(val.id)) selectedDistrictIds.value.push(val.id);
        continue;
      }

      if (states.value.some((s) => s.id === val.id)) {
        stateId.value = val.id;
        continue;
      }

      if (seriesList.value.some((s) => s.id === val.id)) {
        if (!selectedSeriesIds.value.includes(val.id)) selectedSeriesIds.value.push(val.id);
      }
    }
  }

  async function loadDictionaries() {
    dictionariesLoading.value = true;
    try {
      const [r1, r2, r3] = await Promise.all([getRegionDictionary(), getStateDictionary(), getSeriesDictionary()]);
      if (r1.ok) {
        const data = (await r1.json()) as DictionaryTreeNode[];
        regionTree.value = Array.isArray(data) ? data : [];
      }
      if (r2.ok) {
        const data = (await r2.json()) as DictionaryTreeNode[];
        states.value = Array.isArray(data) ? data : [];
      }
      if (r3.ok) {
        const data = (await r3.json()) as DictionaryTreeNode[];
        seriesList.value = Array.isArray(data) ? data : [];
      }
    } finally {
      dictionariesLoading.value = false;
    }
  }

  return {
    regionTree,
    states,
    seriesList,
    selectedRootIds,
    selectedDistrictIds,
    selectedSeriesIds,
    stateId,
    dictionariesLoading,
    districtOptions,
    regionSelectOptions,
    districtSelectOptions,
    seriesSelectOptions,
    stateSelectOptions,
    buildCardDictionaryValues,
    applyDictionaryValues,
    loadDictionaries,
  };
}
