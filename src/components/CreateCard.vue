<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { useForm } from 'vee-validate';
import * as yup from 'yup';
import { createCard } from '../api/cardApi';
import CardDictionaryFields from './CardDictionaryFields.vue';
import ImageLightbox, { type LightboxImage } from './ImageLightbox.vue';
import type { CardRequestDto, CurrencyType, OfferType, ObjectStatus } from '../types/card.types';
import { CurrencyTypeLabels, OfferTypeLabels, ObjectStatusLabels } from '../types/card.types';

const MAX_IMAGES = 10;

const emit = defineEmits<{
  (e: 'created'): void;
}>();

const currencyOptions = computed(() =>
  (Object.keys(CurrencyTypeLabels) as CurrencyType[]).map((k) => ({ value: k, label: CurrencyTypeLabels[k] })),
);
const offerOptions = computed(() =>
  (Object.keys(OfferTypeLabels) as OfferType[]).map((k) => ({ value: k, label: OfferTypeLabels[k] })),
);
const statusOptions = computed(() =>
  (Object.keys(ObjectStatusLabels) as ObjectStatus[]).map((k) => ({ value: k, label: ObjectStatusLabels[k] })),
);

const schema: yup.ObjectSchema<CardRequestDto> = yup
  .object({
    description: yup.string().required(),
    price: yup.number().required().moreThan(0),
    currencyType: yup.mixed<CurrencyType>().oneOf(['SOM', 'DOLLAR']).required(),
    offerType: yup.mixed<OfferType>().oneOf(['SALE', 'RENT']).required(),
    floor: yup.number().required().moreThan(0),
    objectSize: yup.string().required(),
    amountOfRooms: yup.number().required().moreThan(0),
    utilities: yup.string().defined(),
    address: yup.string().required(),
    ownerInfo: yup
      .object({
        firstName: yup.string().required(),
        lastName: yup.string().required(),
        contactInfo: yup
          .object({
            phoneNumber: yup.string().required(),
            email: yup.string().required().email(),
            other: yup.string().defined(),
          })
          .required(),
      })
      .required(),
    status: yup.mixed<ObjectStatus>().oneOf(['ACTIVE', 'COMPLETED', 'CANCELED', 'IN_ARCHIVE']).required(),
    dictionaryValues: yup
      .object()
      .required()
      .test('not-empty', 'dictionaryValues is required', (v) => !!v && Object.keys(v).length > 0),
  })
  .required();

const { errors, handleSubmit, isSubmitting, setFieldValue, defineField } = useForm<CardRequestDto>({
  validationSchema: schema,
  initialValues: {
    description: '',
    price: 1,
    currencyType: 'SOM',
    offerType: 'SALE',
    floor: 1,
    objectSize: '',
    amountOfRooms: 1,
    utilities: '',
    address: '',
    ownerInfo: {
      id: null,
      firstName: '',
      lastName: '',
      contactInfo: {
        id: null,
        phoneNumber: '',
        email: '',
        other: '',
      },
    },
    status: 'ACTIVE',
    dictionaryValues: {},
  },
});

const [description] = defineField('description');
const [address] = defineField('address');
const [price] = defineField('price');
const [currencyType] = defineField('currencyType');
const [offerType] = defineField('offerType');
const [floor] = defineField('floor');
const [objectSize] = defineField('objectSize');
const [amountOfRooms] = defineField('amountOfRooms');
const [utilities] = defineField('utilities');
const [status] = defineField('status');
const [ownerFirstName] = defineField('ownerInfo.firstName');
const [ownerLastName] = defineField('ownerInfo.lastName');
const [ownerPhoneNumber] = defineField('ownerInfo.contactInfo.phoneNumber');
const [ownerEmail] = defineField('ownerInfo.contactInfo.email');
const [ownerOther] = defineField('ownerInfo.contactInfo.other');

function onDictionaryUpdate(dictionaryValues: CardRequestDto['dictionaryValues']) {
  setFieldValue('dictionaryValues', dictionaryValues, false);
}

const selectedImages = ref<File[]>([]);
const previewUrls = ref<string[]>([]);
const imagesLimitHint = ref('');
const lightboxOpen = ref(false);
const lightboxIndex = ref(0);

const lightboxImages = computed<LightboxImage[]>(() =>
  selectedImages.value.map((file, index) => ({
    id: index,
    fileName: file.name,
    src: previewUrls.value[index],
  })),
);

function openPreviewLightbox(index: number) {
  if (!previewUrls.value[index]) return;
  lightboxIndex.value = index;
  lightboxOpen.value = true;
}

function clearPreviews() {
  for (const url of previewUrls.value) URL.revokeObjectURL(url);
  previewUrls.value = [];
}

function onImagesChanged(e: Event) {
  const input = e.target as HTMLInputElement;
  const picked = Array.from(input.files ?? []).filter((f) => f.type.startsWith('image/'));
  const combined = [...selectedImages.value, ...picked];

  if (combined.length > MAX_IMAGES) {
    imagesLimitHint.value = `Можно добавить не более ${MAX_IMAGES} фото. Лишние файлы не добавлены.`;
  } else {
    imagesLimitHint.value = '';
  }

  selectedImages.value = combined.slice(0, MAX_IMAGES);
  clearPreviews();
  previewUrls.value = selectedImages.value.map((f) => URL.createObjectURL(f));
  input.value = '';
}

function removeImage(index: number) {
  selectedImages.value = selectedImages.value.filter((_, i) => i !== index);
  clearPreviews();
  previewUrls.value = selectedImages.value.map((f) => URL.createObjectURL(f));
  imagesLimitHint.value = '';
}

onBeforeUnmount(() => {
  clearPreviews();
});

const submit = handleSubmit(async (dto) => {
  await createCard(dto, selectedImages.value);
  emit('created');
});
</script>

<template>
  <form class="cardForm" @submit.prevent="submit">
    <h2 class="title">Создать объявление</h2>

    <div class="grid2">
      <label class="field">
        Описание
        <textarea v-model="description" class="input" rows="3" />
        <span v-if="errors.description" class="error">{{ errors.description }}</span>
      </label>

      <label class="field">
        Адрес
        <input v-model="address" class="input" />
        <span v-if="errors.address" class="error">{{ errors.address }}</span>
      </label>
    </div>

    <div class="grid3">
      <label class="field">
        Цена
        <input v-model.number="price" class="input" type="number" min="0" step="0.01" />
        <span v-if="errors.price" class="error">{{ errors.price }}</span>
      </label>

      <label class="field">
        Валюта
        <select v-model="currencyType" class="input">
          <option v-for="o in currencyOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
        <span v-if="errors.currencyType" class="error">{{ errors.currencyType }}</span>
      </label>

      <label class="field">
        Тип предложения
        <select v-model="offerType" class="input">
          <option v-for="o in offerOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
        <span v-if="errors.offerType" class="error">{{ errors.offerType }}</span>
      </label>
    </div>

    <div class="grid3">
      <label class="field">
        Этаж
        <input v-model.number="floor" class="input" type="number" min="0" step="1" />
        <span v-if="errors.floor" class="error">{{ errors.floor }}</span>
      </label>

      <label class="field">
        Площадь
        <input v-model="objectSize" class="input" placeholder="например: 54 м²" />
        <span v-if="errors.objectSize" class="error">{{ errors.objectSize }}</span>
      </label>

      <label class="field">
        Комнат
        <input v-model.number="amountOfRooms" class="input" type="number" min="0" step="1" />
        <span v-if="errors.amountOfRooms" class="error">{{ errors.amountOfRooms }}</span>
      </label>
    </div>

    <div class="grid2">
      <label class="field">
        Коммунальные
        <input v-model="utilities" class="input" placeholder="Например: отопление, вода" />
        <span v-if="errors.utilities" class="error">{{ errors.utilities }}</span>
      </label>

      <label class="field">
        Статус
        <select v-model="status" class="input">
          <option v-for="o in statusOptions" :key="o.value" :value="o.value">{{ o.label }}</option>
        </select>
        <span v-if="errors.status" class="error">{{ errors.status }}</span>
      </label>
    </div>

    <fieldset class="fieldset">
      <legend>Владелец</legend>
      <div class="grid2">
        <label class="field">
          Имя
          <input v-model="ownerFirstName" class="input" />
          <span v-if="errors['ownerInfo.firstName']" class="error">{{ errors['ownerInfo.firstName'] }}</span>
        </label>
        <label class="field">
          Фамилия
          <input v-model="ownerLastName" class="input" />
          <span v-if="errors['ownerInfo.lastName']" class="error">{{ errors['ownerInfo.lastName'] }}</span>
        </label>
      </div>
      <div class="grid2">
        <label class="field">
          Телефон
          <input v-model="ownerPhoneNumber" class="input" />
          <span v-if="errors['ownerInfo.contactInfo.phoneNumber']" class="error">{{
            errors['ownerInfo.contactInfo.phoneNumber']
          }}</span>
        </label>
        <label class="field">
          Email
          <input v-model="ownerEmail" class="input" />
          <span v-if="errors['ownerInfo.contactInfo.email']" class="error">{{
            errors['ownerInfo.contactInfo.email']
          }}</span>
        </label>
      </div>
      <label class="field">
        Другое
        <input v-model="ownerOther" class="input" placeholder="Необязательно" />
        <span v-if="errors['ownerInfo.contactInfo.other']" class="error">{{ errors['ownerInfo.contactInfo.other'] }}</span>
      </label>
    </fieldset>

    <CardDictionaryFields :error="errors.dictionaryValues" @update="onDictionaryUpdate" />

    <fieldset class="fieldset">
      <legend>Изображения (до {{ MAX_IMAGES }})</legend>
      <input
        class="input"
        type="file"
        accept="image/*"
        multiple
        :disabled="selectedImages.length >= MAX_IMAGES"
        @change="onImagesChanged"
      />
      <p v-if="imagesLimitHint" class="hint warn">{{ imagesLimitHint }}</p>
      <p v-if="selectedImages.length" class="hint muted">Выбрано: {{ selectedImages.length }} / {{ MAX_IMAGES }}</p>

      <div v-if="previewUrls.length" class="previewGrid">
        <div v-for="(url, idx) in previewUrls" :key="idx" class="previewItem">
          <div
            class="previewViewport"
            role="button"
            tabindex="0"
            title="Открыть фото"
            @click="openPreviewLightbox(idx)"
            @keydown.enter.prevent="openPreviewLightbox(idx)"
            @keydown.space.prevent="openPreviewLightbox(idx)"
          >
            <img class="preview" :src="url" :alt="selectedImages[idx]?.name || 'preview'" />
          </div>
          <button type="button" class="removeBtn" aria-label="Удалить фото" @click.stop="removeImage(idx)">✕</button>
        </div>
      </div>
    </fieldset>

    <ImageLightbox
      v-model:open="lightboxOpen"
      :images="lightboxImages"
      :initial-index="lightboxIndex"
      title="Фото объявления"
    />

    <div class="actions">
      <button class="btn primary" type="submit" :disabled="isSubmitting">Создать</button>
    </div>
  </form>
</template>

<style scoped>
.cardForm {
  border: 1px solid var(--app-ui-panel-border, rgba(255, 255, 255, 0.08));
  background: var(--app-ui-panel-bg, rgba(255, 255, 255, 0.02));
  border-radius: 14px;
  padding: 16px;
  display: grid;
  gap: 14px;
}
.title {
  margin: 0;
  font-size: 18px;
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
  border: 1px solid var(--app-ui-field-border, rgba(255, 255, 255, 0.12));
  background: var(--app-ui-field-bg, rgba(255, 255, 255, 0.03));
  color: inherit;
  border-radius: 10px;
  padding: 10px 12px;
  outline: none;
}
.error {
  color: var(--app-ui-error, #ef4444);
  font-size: 13px;
}
.fieldset {
  border: 1px solid var(--app-ui-divider, rgba(255, 255, 255, 0.08));
  border-radius: 12px;
  padding: 12px;
}
.actions {
  display: flex;
  justify-content: flex-end;
}
.btn {
  border: 1px solid var(--app-ui-field-border, rgba(255, 255, 255, 0.12));
  background: rgba(56, 189, 248, 0.18);
  color: inherit;
  border-radius: 10px;
  padding: 10px 14px;
  cursor: pointer;
  font-weight: 700;
}
.btn.primary {
  background: rgba(34, 197, 94, 0.16);
}
.btn.danger {
  background: rgba(239, 68, 68, 0.16);
}
.hint {
  margin: 6px 0 0;
  font-size: 12px;
  font-weight: 500;
}
.hint.muted {
  opacity: 0.72;
}
.hint.warn {
  color: #f59e0b;
}
.previewGrid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
  gap: 10px;
  margin-top: 10px;
}
.previewItem {
  position: relative;
}
.previewViewport {
  cursor: zoom-in;
  border-radius: 10px;
  overflow: hidden;
}
.previewViewport:focus-visible {
  outline: 2px solid rgba(56, 189, 248, 0.65);
  outline-offset: 2px;
}
.preview {
  width: 100%;
  height: 92px;
  object-fit: cover;
  border-radius: 10px;
  border: 1px solid var(--app-ui-divider, rgba(255, 255, 255, 0.08));
  display: block;
}
.removeBtn {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 24px;
  height: 24px;
  border: none;
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.65);
  color: #fff;
  cursor: pointer;
  font-size: 12px;
}
@media (max-width: 900px) {
  .grid2,
  .grid3 {
    grid-template-columns: 1fr;
  }
}
</style>

