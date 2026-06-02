<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue';
import router from '../router';
import { searchCards, type CardListItem, type CardSearchDictionaryValues, type CardSearchPageResponse } from '../api/cards';
import { getRegionDictionary, getSeriesDictionary, getStateDictionary, type DictionaryTreeNode } from '../api/dictionary';
import DeleteCard from '../components/DeleteCard.vue';
import ImageLightbox from '../components/ImageLightbox.vue';
import type { CardImageItem } from '../api/cards';
import { cardImageUrl } from '../utils/cardImageUrl';
import { getCurrentUser } from '../auth/currentUser';
import {
  cardListItemToRequestDto,
  saveCardEditDraft,
  saveCardEditImages,
  saveCardEditMeta,
} from '../utils/cardMappers';
import { canManageCard, canViewOwnerContacts, parseCreatedByUserId } from '../utils/cardPermissions';
import {
  ObjectStatusLabels,
  OfferTypeLabels,
  type ObjectStatus,
  type OfferType,
} from '../types/card.types';

const CURRENCY_OPTIONS = [
  { value: 'SOM' as const, label: 'сом' },
  { value: 'DOLLAR' as const, label: '$' },
];

const STATUS_OPTIONS = [
  { value: 'ACTIVE' as const, label: 'Активный' },
  { value: 'COMPLETED' as const, label: 'Завершенный' },
  { value: 'CANCELED' as const, label: 'Отменен' },
  { value: 'IN_ARCHIVE' as const, label: 'В архиве' },
];

const SORT_BY_OPTIONS = [
  { value: 'price', label: 'Цена' },
  { value: 'id', label: 'ID' },
  { value: 'createdAt', label: 'Дата создания' },
  { value: 'updatedAt', label: 'Дата обновления' },
];

const SORT_DIR_OPTIONS = [
  { value: 'asc', label: 'По возрастанию' },
  { value: 'desc', label: 'По убыванию' },
];

const keyWord = ref('');
const roomAmountNum = ref<number | null>(null);
/** Мин./макс. цена в фильтре — double (числовые поля). */
const minPrice = ref<number | null>(null);
const maxPrice = ref<number | null>(null);
const currencyType = ref<string | null>(null);
const status = ref<string | null>(null);
const stateId = ref<number | null>(null);

const sortBy = ref('price');
const sortDir = ref('desc');
const page = ref(0);
const size = ref(10);

const priceError = ref('');

const regionTree = ref<DictionaryTreeNode[]>([]);
const states = ref<DictionaryTreeNode[]>([]);
const seriesList = ref<DictionaryTreeNode[]>([]);

/** Регионы / районы / серии — массивы для Naive UI n-select multiple */
const selectedRootIds = ref<number[]>([]);
const selectedDistrictIds = ref<number[]>([]);
const selectedSeriesIds = ref<number[]>([]);

const loading = ref(false);
const result = ref<CardSearchPageResponse | null>(null);

const rows = computed(() => result.value?.content ?? []);
const totalPages = computed(() => result.value?.totalPages ?? 0);
const isFirst = computed(() => result.value?.first ?? true);
const isLast = computed(() => result.value?.last ?? true);

/** Районы только внутри выбранных регионов */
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
const currencySelectOptions = computed(() => CURRENCY_OPTIONS.map((c) => ({ label: c.label, value: c.value })));
const statusSelectOptions = computed(() => STATUS_OPTIONS.map((s) => ({ label: s.label, value: s.value })));
const stateSelectOptions = computed(() => states.value.map((st) => ({ label: st.name, value: st.id })));
const sortByOptions = computed(() => SORT_BY_OPTIONS.map((o) => ({ label: o.label, value: o.value })));
const sortDirOptions = computed(() => SORT_DIR_OPTIONS.map((o) => ({ label: o.label, value: o.value })));
const pageSizeOptions = computed(() =>
  [5, 10, 20, 50].map((n) => ({ label: String(n), value: n })),
);

watch(
  selectedRootIds,
  () => {
    const allow = new Set(districtOptions.value.map((d) => d.id));
    selectedDistrictIds.value = selectedDistrictIds.value.filter((id) => allow.has(id));
  },
  { deep: true },
);

function validatePrices(): boolean {
  priceError.value = '';
  const minP = minPrice.value;
  const maxP = maxPrice.value;
  if (minP !== null && maxP !== null && maxP <= minP) {
    priceError.value = 'Максимальная цена должна быть больше минимальной';
    return false;
  }
  return true;
}

function findTreeNode(id: number): DictionaryTreeNode | undefined {
  for (const r of regionTree.value) {
    if (r.id === id) return r;
    for (const ch of r.children ?? []) {
      if (ch.id === id) return ch;
    }
  }
  return undefined;
}

function buildDictionaryValues(): CardSearchDictionaryValues | null {
  const out: CardSearchDictionaryValues = {};

  const byType: Record<string, { id: number; name: string }[]> = {};

  for (const rid of selectedRootIds.value) {
    const node = regionTree.value.find((r) => r.id === rid);
    if (node) {
      const t = node.type || 'REGION';
      if (!byType[t]) byType[t] = [];
      byType[t].push({ id: node.id, name: node.name });
    }
  }

  for (const did of selectedDistrictIds.value) {
    const node = findTreeNode(did);
    if (node) {
      const t = node.type || 'DISTRICT';
      if (!byType[t]) byType[t] = [];
      byType[t].push({ id: node.id, name: node.name });
    }
  }

  for (const [k, arr] of Object.entries(byType)) {
    if (arr.length > 0) out[k] = arr;
  }

  if (stateId.value !== null) {
    const st = states.value.find((s) => s.id === stateId.value);
    if (st) {
      out.STATE = [{ id: st.id, name: st.name }];
    }
  }

  const seriesEntries: { id: number; name: string }[] = [];
  for (const s of seriesList.value) {
    if (selectedSeriesIds.value.includes(s.id)) {
      seriesEntries.push({ id: s.id, name: s.name });
    }
  }
  if (seriesEntries.length > 0) {
    out.SERIES = seriesEntries;
  }

  return Object.keys(out).length > 0 ? out : null;
}

function buildSearchBody(forPage: number): Parameters<typeof searchCards>[0] {
  const minP = minPrice.value;
  const maxP = maxPrice.value;
  const kw = keyWord.value.trim();
  const ra = roomAmountNum.value;

  return {
    keyWord: kw || null,
    roomAmount: ra,
    currencyType: currencyType.value,
    status: status.value,
    maxPrice: maxP,
    minPrice: minP,
    dictionaryValues: buildDictionaryValues(),
    sortBy: sortBy.value,
    sortDir: sortDir.value,
    page: forPage,
    size: size.value,
  };
}

async function fetchPage(nextPage = page.value) {
  if (!validatePrices()) return;
  loading.value = true;
  try {
    page.value = nextPage;
    const res = await searchCards(buildSearchBody(page.value));
    if (!res.ok) return;
    result.value = (await res.json()) as CardSearchPageResponse;
  } finally {
    loading.value = false;
  }
}

async function onSearch() {
  await fetchPage(0);
}

async function loadDictionaries() {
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
}

/** Индекс слайда по id карточки */
const slideByCardId = reactive<Record<number, number>>({});

function getSlideIndex(cardId: number) {
  return slideByCardId[cardId] ?? 0;
}

function setSlideIndex(cardId: number, idx: number) {
  slideByCardId[cardId] = idx;
}

const imageLoadFailed = reactive<Record<number, boolean>>({});

function nextSlide(row: CardListItem) {
  const n = row.images?.length ?? 0;
  if (n <= 1) return;
  imageLoadFailed[row.id] = false;
  setSlideIndex(row.id, (getSlideIndex(row.id) + 1) % n);
}

function prevSlide(row: CardListItem) {
  const n = row.images?.length ?? 0;
  if (n <= 1) return;
  imageLoadFailed[row.id] = false;
  setSlideIndex(row.id, (getSlideIndex(row.id) - 1 + n) % n);
}

function cardImageSrc(row: CardListItem, slideIndex?: number): string | null {
  const imgs = row.images;
  if (!imgs?.length) return null;
  const idx = slideIndex ?? getSlideIndex(row.id);
  const img = imgs[idx] ?? imgs[0];
  return cardImageUrl(img);
}

const lightboxOpen = ref(false);
const lightboxImages = ref<CardImageItem[]>([]);
const lightboxIndex = ref(0);

function openImageLightbox(images: CardImageItem[], index: number) {
  if (!images.length) return;
  lightboxImages.value = images;
  lightboxIndex.value = index;
  lightboxOpen.value = true;
}

function openListImageLightbox(row: CardListItem) {
  if (!row.images?.length || imageLoadFailed[row.id]) return;
  openImageLightbox(row.images, getSlideIndex(row.id));
}

function openDetailImageLightbox() {
  if (!detailCard.value?.images?.length || detailImageLoadFailed.value) return;
  openImageLightbox(detailCard.value.images, detailSlideIndex.value);
}

function currencyLabel(code: string | null | undefined): string {
  if (code === 'SOM') return 'сом';
  if (code === 'DOLLAR') return '$';
  return code ?? '—';
}

function formatCost(row: CardListItem): string {
  if (row.price == null) return '—';
  const cur = currencyLabel(row.currencyType);
  return `${row.price} ${cur}`;
}

const detailCard = ref<CardListItem | null>(null);
const detailSlideIndex = ref(0);
const detailImageLoadFailed = ref(false);

const DICTIONARY_KEY_LABELS: Record<string, string> = {
  REGION: 'Регион',
  DISTRICT: 'Район',
  STATE: 'Состояние',
  SERIES: 'Серия',
};

function offerTypeLabel(code: string | null | undefined): string {
  if (code === 'SALE' || code === 'RENT') return OfferTypeLabels[code as OfferType];
  return code ?? '—';
}

function statusLabel(code: string | null | undefined): string {
  if (code === 'ACTIVE' || code === 'COMPLETED' || code === 'CANCELED' || code === 'IN_ARCHIVE') {
    return ObjectStatusLabels[code as ObjectStatus];
  }
  return code ?? '—';
}

function dictionaryEntries(dv: Record<string, unknown> | undefined): { label: string; value: string }[] {
  if (!dv) return [];
  const out: { label: string; value: string }[] = [];

  for (const [key, val] of Object.entries(dv)) {
    const names: string[] = [];
    if (Array.isArray(val)) {
      for (const item of val) {
        if (item && typeof item === 'object' && 'name' in item) {
          names.push(String((item as { name: unknown }).name));
        }
      }
    } else if (val && typeof val === 'object' && 'name' in val) {
      names.push(String((val as { name: unknown }).name));
    }
    if (names.length > 0) {
      out.push({ label: DICTIONARY_KEY_LABELS[key] ?? key, value: names.join(', ') });
    }
  }

  return out;
}

type OwnerDisplay = {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  email: string;
  other: string;
};

function parseOwnerInfo(raw: unknown): OwnerDisplay | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const contact =
    o.contactInfo && typeof o.contactInfo === 'object' ? (o.contactInfo as Record<string, unknown>) : o;

  return {
    firstName: typeof o.firstName === 'string' ? o.firstName : '',
    lastName: typeof o.lastName === 'string' ? o.lastName : '',
    phoneNumber:
      typeof contact.phoneNumber === 'string'
        ? contact.phoneNumber
        : typeof o.phoneNumber === 'string'
          ? o.phoneNumber
          : '',
    email: typeof contact.email === 'string' ? contact.email : typeof o.email === 'string' ? o.email : '',
    other: typeof contact.other === 'string' ? contact.other : '',
  };
}

type CreatedByDisplay = {
  id: number | null;
  username: string;
  fullName: string;
};

function parseCreatedBy(raw: unknown): CreatedByDisplay | null {
  if (!raw || typeof raw !== 'object') return null;
  const u = raw as Record<string, unknown>;
  const firstName = typeof u.firstName === 'string' ? u.firstName : '';
  const lastName = typeof u.lastName === 'string' ? u.lastName : '';
  return {
    id: typeof u.id === 'number' ? u.id : null,
    username: typeof u.username === 'string' ? u.username : '',
    fullName: [firstName, lastName].filter(Boolean).join(' '),
  };
}

const currentUser = computed(() => getCurrentUser());

const detailOwner = computed(() => (detailCard.value ? parseOwnerInfo(detailCard.value.ownerInfo) : null));
const detailCreatedBy = computed(() => (detailCard.value ? parseCreatedBy(detailCard.value.createdBy) : null));
const detailCanViewOwnerContacts = computed(() =>
  detailCard.value ? canViewOwnerContacts(currentUser.value, detailCard.value) : false,
);

function canManageCardRow(row: CardListItem): boolean {
  return canManageCard(currentUser.value, row);
}
const detailDictionaryRows = computed(() =>
  detailCard.value ? dictionaryEntries(detailCard.value.dictionaryValues as Record<string, unknown> | undefined) : [],
);

function openDetails(row: CardListItem) {
  detailCard.value = row;
  detailSlideIndex.value = 0;
  detailImageLoadFailed.value = false;
}

function closeDetails() {
  detailCard.value = null;
}

function prevDetailSlide() {
  const n = detailCard.value?.images?.length ?? 0;
  if (n <= 1) return;
  detailImageLoadFailed.value = false;
  detailSlideIndex.value = (detailSlideIndex.value - 1 + n) % n;
}

function nextDetailSlide() {
  const n = detailCard.value?.images?.length ?? 0;
  if (n <= 1) return;
  detailImageLoadFailed.value = false;
  detailSlideIndex.value = (detailSlideIndex.value + 1) % n;
}

function detailImageSrc(): string | null {
  if (!detailCard.value) return null;
  return cardImageSrc(detailCard.value, detailSlideIndex.value);
}

function onAddCard() {
  router.push({ name: 'card-create' });
}

function onEditCard(row: CardListItem) {
  if (!canManageCardRow(row)) return;
  saveCardEditDraft(row.id, cardListItemToRequestDto(row));
  saveCardEditImages(row.id, row.images ?? []);
  saveCardEditMeta(row.id, { createdByUserId: parseCreatedByUserId(row.createdBy) });
  router.push({ name: 'card-edit', params: { id: String(row.id) } });
}

function onCardDeleted() {
  void fetchPage(page.value);
}

onMounted(async () => {
  await loadDictionaries();
  void onSearch();
});
</script>

<template>
  <section class="page naive-search-page">
      <header class="header">
        <div class="titleWrap">
          <n-button quaternary size="small" @click="router.push({ name: 'home' })">← На главную</n-button>
          <h1 class="title">Поиск объявлений</h1>
        </div>
      </header>

      <n-card class="searchCard" size="small" title="Параметры поиска">
        <n-form :show-feedback="false" label-placement="left" label-width="auto" size="small">
          <n-grid :cols="24" :x-gap="12" :y-gap="10">
            <n-form-item-gi :span="12" label="Ключевое слово">
              <n-input v-model:value="keyWord" clearable placeholder="Необязательно" />
            </n-form-item-gi>
            <n-form-item-gi :span="12" label="Комнат">
              <n-input-number
                v-model:value="roomAmountNum"
                class="fullWidthNum"
                clearable
                :min="0"
                :step="1"
                :show-button="false"
                placeholder="Необязательно"
              />
            </n-form-item-gi>

            <n-form-item-gi :span="12" label="Мин. цена">
              <n-input-number
                v-model:value="minPrice"
                class="fullWidthNum"
                clearable
                :min="0"
                :precision="2"
                :show-button="false"
                placeholder="Необязательно"
              />
            </n-form-item-gi>
            <n-form-item-gi :span="12" label="Макс. цена">
              <n-input-number
                v-model:value="maxPrice"
                class="fullWidthNum"
                clearable
                :min="0"
                :precision="2"
                :show-button="false"
                placeholder="Необязательно"
              />
            </n-form-item-gi>

            <n-form-item-gi v-if="priceError" :span="24">
              <n-text type="error">{{ priceError }}</n-text>
            </n-form-item-gi>

            <n-form-item-gi :span="8" label="Валюта">
              <n-select
                v-model:value="currencyType"
                clearable
                placeholder="Не выбрано"
                :options="currencySelectOptions"
              />
            </n-form-item-gi>
            <n-form-item-gi :span="8" label="Статус">
              <n-select v-model:value="status" clearable placeholder="Не выбрано" :options="statusSelectOptions" />
            </n-form-item-gi>
            <n-form-item-gi :span="8" label="Состояние">
              <n-select
                v-model:value="stateId"
                clearable
                placeholder="Не выбрано"
                :options="stateSelectOptions"
              />
            </n-form-item-gi>

            <n-form-item-gi :span="24">
              <n-divider title-placement="left" style="margin: 4px 0 0">Локация</n-divider>
              <n-text depth="3" style="font-size: 12px; display: block; margin-bottom: 8px">
                Сначала регионы, затем районы. Несколько значений — в поле со списком.
              </n-text>
            </n-form-item-gi>
            <n-form-item-gi :span="12" label="Регионы">
              <n-select
                v-model:value="selectedRootIds"
                multiple
                filterable
                clearable
                placeholder="Регионы"
                :options="regionSelectOptions"
                max-tag-count="responsive"
              />
            </n-form-item-gi>
            <n-form-item-gi :span="12" label="Районы">
              <n-select
                v-model:value="selectedDistrictIds"
                multiple
                filterable
                clearable
                placeholder="Районы"
                :options="districtSelectOptions"
                :disabled="districtSelectOptions.length === 0"
                max-tag-count="responsive"
              />
            </n-form-item-gi>

            <n-form-item-gi :span="24" label="Серия">
              <n-select
                v-model:value="selectedSeriesIds"
                multiple
                filterable
                clearable
                placeholder="Серии"
                :options="seriesSelectOptions"
                max-tag-count="responsive"
              />
            </n-form-item-gi>

            <n-form-item-gi :span="8" label="Сортировка">
              <n-select v-model:value="sortBy" :options="sortByOptions" />
            </n-form-item-gi>
            <n-form-item-gi :span="8" label="Направление">
              <n-select v-model:value="sortDir" :options="sortDirOptions" />
            </n-form-item-gi>
            <n-form-item-gi :span="8" label="На странице">
              <n-select v-model:value="size" :options="pageSizeOptions" @update:value="() => fetchPage(0)" />
            </n-form-item-gi>

            <n-form-item-gi :span="24">
              <n-space justify="end">
                <n-button type="primary" :loading="loading" @click="onSearch">Искать</n-button>
              </n-space>
            </n-form-item-gi>
          </n-grid>
        </n-form>
      </n-card>

    <div class="card resultsCard">
      <div class="tableHeader">
        <div class="pager">
          <button class="button button-secondary" type="button" :disabled="loading || isFirst" @click="fetchPage(page - 1)">
            Назад
          </button>
          <span class="muted">Стр. {{ (result?.number ?? 0) + 1 }} / {{ totalPages || 1 }}</span>
          <button class="button button-secondary" type="button" :disabled="loading || isLast" @click="fetchPage(page + 1)">
            Вперёд
          </button>
        </div>
        <div class="resultsToolbar">
          <span class="muted">Всего: {{ result?.totalElements ?? 0 }}</span>
          <button class="button" type="button" @click="onAddCard">Добавить</button>
        </div>
      </div>

      <div v-if="!loading && rows.length === 0" class="emptyState muted">Нет результатов</div>

      <article v-for="row in rows" :key="row.id" class="propertyCard">
        <div class="mediaCol">
          <div class="slider">
            <div
              class="sliderViewport"
              :class="{ sliderViewportZoom: row.images?.length && !imageLoadFailed[row.id] }"
              role="button"
              :tabindex="row.images?.length && !imageLoadFailed[row.id] ? 0 : undefined"
              :title="row.images?.length && !imageLoadFailed[row.id] ? 'Открыть фото' : undefined"
              @click="openListImageLightbox(row)"
              @keydown.enter.prevent="openListImageLightbox(row)"
              @keydown.space.prevent="openListImageLightbox(row)"
            >
              <div v-if="!row.images?.length || imageLoadFailed[row.id]" class="sliderPlaceholder">Нет фото</div>
              <img
                v-else
                :key="`${row.id}-${getSlideIndex(row.id)}`"
                class="sliderImg"
                :src="cardImageSrc(row)!"
                :alt="row.images![getSlideIndex(row.id)]?.fileName || 'Фото'"
                loading="lazy"
                @error="imageLoadFailed[row.id] = true"
              />
            </div>
            <div v-if="(row.images?.length ?? 0) > 1" class="sliderNav" @click.stop>
              <button type="button" class="sliderBtn sliderBtnCompact" aria-label="Предыдущее фото" @click="prevSlide(row)">
                ‹
              </button>
              <span class="sliderCounter">{{ getSlideIndex(row.id) + 1 }} / {{ row.images?.length }}</span>
              <button type="button" class="sliderBtn sliderBtnCompact" aria-label="Следующее фото" @click="nextSlide(row)">
                ›
              </button>
            </div>
          </div>
        </div>

        <div class="infoCol">
          <div class="summaryBlock">
            <div class="summaryRow">
              <span class="summaryLabel">Количество комнат</span>
              <span class="summaryValue">{{ row.amountOfRooms ?? '—' }}</span>
            </div>
            <div class="summaryRow">
              <span class="summaryLabel">Площадь</span>
              <span class="summaryValue">{{ row.objectSize ?? '—' }}</span>
            </div>
            <div class="summaryRow">
              <span class="summaryLabel">Этаж</span>
              <span class="summaryValue">{{ row.floor ?? '—' }}</span>
            </div>
          </div>
          <div class="summaryBlock summaryBlockBottom">
            <div class="summaryRow">
              <span class="summaryLabel">Стоимость</span>
              <span class="summaryValue summaryStrong">{{ formatCost(row) }}</span>
            </div>
            <div class="summaryRow">
              <span class="summaryLabel">Адрес</span>
              <span class="summaryValue">{{ row.address ?? '—' }}</span>
            </div>
          </div>

          <div class="cardActions">
            <button class="button" type="button" @click="openDetails(row)">Детально</button>
            <template v-if="canManageCardRow(row)">
              <button class="button button-secondary" type="button" @click="onEditCard(row)">Изменить</button>
              <DeleteCard :card-id="row.id" class="deleteBtn" @deleted="onCardDeleted" />
            </template>
          </div>
        </div>
      </article>
    </div>

    <div v-if="detailCard" class="overlay" role="dialog" aria-modal="true" @click.self="closeDetails">
      <div class="detailModal">
        <header class="detailHeader">
          <h2 class="detailTitle">Объявление #{{ detailCard.id }}</h2>
          <button type="button" class="iconBtn" aria-label="Закрыть" @click="closeDetails">✕</button>
        </header>

        <div class="detailContent">
          <div class="detailCarousel">
            <div
              class="detailCarouselViewport"
              :class="{ detailCarouselViewportZoom: detailCard.images?.length && !detailImageLoadFailed }"
              role="button"
              :tabindex="detailCard.images?.length && !detailImageLoadFailed ? 0 : undefined"
              title="Открыть фото"
              @click="openDetailImageLightbox"
              @keydown.enter.prevent="openDetailImageLightbox"
              @keydown.space.prevent="openDetailImageLightbox"
            >
              <div
                v-if="!detailCard.images?.length || detailImageLoadFailed"
                class="detailCarouselPlaceholder"
              >
                Нет фото
              </div>
              <img
                v-else
                :key="`detail-${detailCard.id}-${detailSlideIndex}`"
                class="detailCarouselImg"
                :src="detailImageSrc()!"
                :alt="detailCard.images![detailSlideIndex]?.fileName || 'Фото'"
                @error="detailImageLoadFailed = true"
              />
            </div>
            <div v-if="(detailCard.images?.length ?? 0) > 1" class="detailCarouselNav" @click.stop>
              <button type="button" class="sliderBtn sliderBtnCompact" aria-label="Предыдущее фото" @click="prevDetailSlide">
                ‹
              </button>
              <span class="sliderCounter">{{ detailSlideIndex + 1 }} / {{ detailCard.images?.length }}</span>
              <button type="button" class="sliderBtn sliderBtnCompact" aria-label="Следующее фото" @click="nextDetailSlide">
                ›
              </button>
            </div>
          </div>

          <div class="detailBody">
          <section class="detailSection">
            <h3 class="detailSectionTitle">Основное</h3>
            <dl class="detailDl">
              <dt>Описание</dt>
              <dd class="detailMultiline">{{ detailCard.description ?? '—' }}</dd>
              <dt>Цена</dt>
              <dd class="detailStrong">{{ formatCost(detailCard) }}</dd>
              <dt>Валюта</dt>
              <dd>{{ currencyLabel(detailCard.currencyType) }}</dd>
              <dt>Тип предложения</dt>
              <dd>{{ offerTypeLabel(detailCard.offerType) }}</dd>
              <dt>Этаж</dt>
              <dd>{{ detailCard.floor ?? '—' }}</dd>
              <dt>Площадь</dt>
              <dd>{{ detailCard.objectSize ?? '—' }}</dd>
              <dt>Комнат</dt>
              <dd>{{ detailCard.amountOfRooms ?? '—' }}</dd>
              <dt>Коммунальные</dt>
              <dd>{{ detailCard.utilities ?? '—' }}</dd>
              <dt>Адрес</dt>
              <dd>{{ detailCard.address ?? '—' }}</dd>
              <dt>Статус</dt>
              <dd>{{ statusLabel(detailCard.status) }}</dd>
              <dt>Создано</dt>
              <dd>{{ detailCard.createdAt ?? '—' }}</dd>
              <dt>Обновлено</dt>
              <dd>{{ detailCard.updatedAt ?? '—' }}</dd>
            </dl>
          </section>

          <section v-if="detailDictionaryRows.length" class="detailSection">
            <h3 class="detailSectionTitle">Локация и характеристики</h3>
            <dl class="detailDl">
              <template v-for="row in detailDictionaryRows" :key="row.label">
                <dt>{{ row.label }}</dt>
                <dd>{{ row.value }}</dd>
              </template>
            </dl>
          </section>

          <section v-if="detailOwner" class="detailSection">
            <h3 class="detailSectionTitle">Владелец</h3>
            <dl class="detailDl">
              <dt>Имя</dt>
              <dd>{{ detailOwner.firstName || '—' }}</dd>
              <dt>Фамилия</dt>
              <dd>{{ detailOwner.lastName || '—' }}</dd>
              <template v-if="detailCanViewOwnerContacts">
                <dt>Телефон</dt>
                <dd>{{ detailOwner.phoneNumber || '—' }}</dd>
                <dt>Email</dt>
                <dd>{{ detailOwner.email || '—' }}</dd>
                <dt>Другое</dt>
                <dd>{{ detailOwner.other || '—' }}</dd>
              </template>
              <template v-else>
                <dt>Контакты</dt>
                <dd class="detailRestricted muted">
                  Доступны только автору объявления и администратору
                </dd>
              </template>
            </dl>
          </section>

          <section v-if="detailCreatedBy" class="detailSection">
            <h3 class="detailSectionTitle">Создал</h3>
            <dl class="detailDl">
              <dt v-if="detailCreatedBy.id">ID</dt>
              <dd v-if="detailCreatedBy.id">{{ detailCreatedBy.id }}</dd>
              <dt>Логин</dt>
              <dd>{{ detailCreatedBy.username || '—' }}</dd>
              <dt v-if="detailCreatedBy.fullName">ФИО</dt>
              <dd v-if="detailCreatedBy.fullName">{{ detailCreatedBy.fullName }}</dd>
            </dl>
          </section>
          </div>
        </div>

        <footer class="detailFooter">
          <button class="button button-secondary" type="button" @click="closeDetails">Закрыть</button>
        </footer>
      </div>
    </div>

    <ImageLightbox v-model:open="lightboxOpen" :images="lightboxImages" :initial-index="lightboxIndex" />
    </section>
</template>

<style scoped>
.page {
  max-width: var(--app-content-max, min(1680px, calc(100vw - 48px)));
  margin: 0 auto;
  padding: 24px 0;
}
.header {
  margin-bottom: 16px;
}
.titleWrap {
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
.card {
  border: 1px solid var(--app-ui-panel-border);
  background: var(--app-ui-panel-bg);
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 16px;
}
.formCard {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.sectionTitle {
  margin: 0 0 4px;
  font-size: 16px;
  font-weight: 800;
}
.grid2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.grid3 {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}
.field {
  display: grid;
  gap: 6px;
  font-weight: 700;
  font-size: 13px;
}
.input {
  border: 1px solid var(--app-ui-field-border);
  background: var(--app-ui-field-bg);
  color: inherit;
  border-radius: 10px;
  padding: 10px 12px;
  outline: none;
}
.inputNumber::-webkit-outer-spin-button,
.inputNumber::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}
.inputNumber {
  appearance: textfield;
  -moz-appearance: textfield;
}
.fieldError {
  margin: 0;
  color: var(--app-ui-error);
  font-size: 13px;
}
.dictBlock {
  border-top: 1px solid var(--app-ui-divider);
  padding-top: 12px;
}
.dictTitle {
  margin: 0 0 6px;
  font-size: 14px;
  font-weight: 700;
}
.dictBlockCompact {
  padding-top: 10px;
}
.dictHint {
  margin: 0 0 10px;
  font-size: 12px;
  line-height: 1.4;
  opacity: 0.72;
}
.locationRow {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  align-items: stretch;
}
.compactMulti {
  width: 100%;
  max-height: 132px;
  overflow-y: auto;
  padding: 6px 8px;
  line-height: 1.35;
}
.compactMulti:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.chip {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  border-radius: 10px;
  border: 1px solid var(--app-ui-chip-border);
  background: var(--app-ui-chip-bg);
  cursor: pointer;
  font-weight: 600;
}
.formActions {
  display: flex;
  justify-content: flex-end;
}
.button {
  border: 1px solid var(--app-ui-field-border);
  background: rgba(56, 189, 248, 0.18);
  color: inherit;
  border-radius: 10px;
  padding: 10px 16px;
  cursor: pointer;
  font-weight: 700;
}
.button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.button-secondary {
  background: var(--app-ui-secondary-btn-bg);
}
.button-danger {
  background: rgba(239, 68, 68, 0.18);
  border-color: rgba(239, 68, 68, 0.45);
}
.button-danger:hover:enabled {
  background: rgba(239, 68, 68, 0.28);
}
.resultsCard {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.tableHeader {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.resultsToolbar {
  display: flex;
  align-items: center;
  gap: 12px;
}
.pager {
  display: flex;
  align-items: center;
  gap: 10px;
}
.muted {
  opacity: 0.8;
}
.emptyState {
  text-align: center;
  padding: 24px;
}
.propertyCard {
  display: flex;
  flex-wrap: nowrap;
  align-items: flex-start;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px solid var(--app-ui-property-border);
  background: var(--app-ui-property-bg);
}
.mediaCol {
  flex: 0 0 132px;
  width: 132px;
  max-width: 132px;
}
.slider {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.sliderViewport {
  position: relative;
  width: 100%;
  height: 96px;
  border-radius: 8px;
  overflow: hidden;
  background: var(--app-ui-slider-bg);
  border: 1px solid var(--app-ui-slider-border);
}
.sliderViewportZoom {
  cursor: zoom-in;
}
.sliderViewportZoom:focus-visible {
  outline: 2px solid rgba(56, 189, 248, 0.65);
  outline-offset: 2px;
}
.sliderImg {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.sliderPlaceholder {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 12px;
  font-weight: 700;
  opacity: 0.65;
}
.sliderNav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.sliderBtn {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  border: 1px solid var(--app-ui-field-border);
  background: var(--app-ui-icon-btn-bg);
  color: inherit;
  font-size: 20px;
  line-height: 1;
  cursor: pointer;
}
.sliderBtnCompact {
  width: 26px;
  height: 26px;
  font-size: 16px;
  border-radius: 8px;
}
.sliderCounter {
  font-size: 13px;
  opacity: 0.85;
}
.mediaCol .sliderCounter {
  font-size: 11px;
}
.infoCol {
  flex: 1 1 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.summaryBlock {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.summaryBlockBottom {
  padding-top: 6px;
  border-top: 1px solid var(--app-ui-divider);
}
.summaryRow {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: baseline;
}
.summaryLabel {
  font-weight: 700;
  opacity: 0.75;
  font-size: 12px;
}
.summaryValue {
  text-align: right;
  font-weight: 600;
  font-size: 13px;
  word-break: break-word;
}
.summaryStrong {
  font-size: 15px;
  font-weight: 800;
}
.cardActions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 4px;
  align-items: center;
}
.cardActions .button {
  padding: 8px 12px;
  font-size: 13px;
}
.cardActions :deep(.deleteBtn) {
  border: 1px solid var(--app-ui-field-border);
  background: rgba(239, 68, 68, 0.18);
  border-color: rgba(239, 68, 68, 0.45);
  border-radius: 10px;
  padding: 10px 16px;
  font-weight: 700;
}
.cardActions :deep(.deleteBtn:hover:enabled) {
  background: rgba(239, 68, 68, 0.28);
}

.overlay {
  position: fixed;
  inset: 0;
  z-index: 10000;
  background: rgba(0, 0, 0, 0.5);
  display: grid;
  place-items: center;
  padding: 16px;
}
.detailModal {
  width: min(1040px, 100%);
  max-height: min(92vh, 920px);
  display: flex;
  flex-direction: column;
  border-radius: 16px;
  border: 1px solid var(--app-ui-modal-border);
  background: var(--app-ui-modal-bg);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.45);
}
.detailHeader {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--app-ui-modal-header-border);
}
.detailTitle {
  margin: 0;
  font-size: 18px;
  font-weight: 800;
}
.iconBtn {
  border: 1px solid var(--app-ui-field-border);
  background: var(--app-ui-field-bg);
  color: inherit;
  border-radius: 10px;
  padding: 8px 12px;
  cursor: pointer;
}
.detailContent {
  display: flex;
  flex: 1 1 auto;
  align-items: stretch;
  gap: 16px;
  padding: 12px 16px;
  min-height: 0;
  overflow: hidden;
}
.detailCarousel {
  flex: 0 0 200px;
  width: 200px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.detailCarouselViewport {
  position: relative;
  width: 100%;
  height: 130px;
  border-radius: 10px;
  overflow: hidden;
  background: var(--app-ui-slider-bg);
  border: 1px solid var(--app-ui-slider-border);
}
.detailCarouselViewportZoom {
  cursor: zoom-in;
}
.detailCarouselViewportZoom:focus-visible {
  outline: 2px solid rgba(56, 189, 248, 0.65);
  outline-offset: 2px;
}
.detailCarouselImg {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.detailCarouselPlaceholder {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-weight: 700;
  opacity: 0.65;
}
.detailCarouselNav {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.detailBody {
  flex: 1 1 0;
  min-width: 0;
  min-height: 0;
  padding: 0;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.detailStrong {
  font-weight: 800;
}
.detailSectionTitle {
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 800;
  opacity: 0.95;
}
.detailSection {
  padding-bottom: 4px;
}
.detailDl {
  display: grid;
  grid-template-columns: minmax(140px, 32%) 1fr;
  gap: 10px 16px;
  margin: 0;
  font-size: 14px;
}
.detailDl dt {
  margin: 0;
  font-weight: 700;
  opacity: 0.65;
}
.detailDl dd {
  margin: 0;
  word-break: break-word;
}
.detailMultiline {
  white-space: pre-wrap;
}
.detailRestricted {
  font-size: 13px;
}
.detailFooter {
  padding: 12px 16px 16px;
  border-top: 1px solid var(--app-ui-modal-header-border);
  display: flex;
  justify-content: flex-end;
}
@media (max-width: 900px) {
  .grid2,
  .grid3 {
    grid-template-columns: 1fr;
  }
  .locationRow {
    grid-template-columns: 1fr;
  }
  .propertyCard {
    flex-wrap: wrap;
  }
  .mediaCol {
    flex: 1 1 100%;
    width: 100%;
    max-width: 100%;
  }
  .sliderViewport {
    height: 140px;
  }
  .detailContent {
    flex-direction: column;
    overflow: auto;
  }
  .detailCarousel {
    flex: 0 0 auto;
    width: 100%;
  }
  .detailCarouselViewport {
    height: 160px;
  }
  .detailBody {
    flex: 1 1 auto;
    overflow: visible;
  }
}
</style>
