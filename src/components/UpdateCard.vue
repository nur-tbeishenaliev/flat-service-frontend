<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useForm } from 'vee-validate';
import * as yup from 'yup';
import { updateCard } from '../api/cardApi';
import CardDictionaryFields from './CardDictionaryFields.vue';
import CardImagesManager from './CardImagesManager.vue';
import type { CardImageItem } from '../api/cards';
import type { CardRequestDto, CurrencyType, OfferType, ObjectStatus } from '../types/card.types';
import { CurrencyTypeLabels, OfferTypeLabels, ObjectStatusLabels } from '../types/card.types';

const props = defineProps<{
  cardId: number;
  initialValues: CardRequestDto;
  initialImages: CardImageItem[];
}>();

const emit = defineEmits<{
  (e: 'updated'): void;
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

const { errors, handleSubmit, isSubmitting, setValues, setFieldValue, defineField } = useForm<CardRequestDto>({
  validationSchema: schema,
  initialValues: props.initialValues,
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

onMounted(() => {
  setValues(props.initialValues);
});

const submit = handleSubmit(async (dto) => {
  await updateCard(props.cardId, dto);
  emit('updated');
});
</script>

<template>
  <form class="cardForm" @submit.prevent="submit">
    <h2 class="title">Обновить объявление #{{ cardId }}</h2>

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

    <CardDictionaryFields
      :initial-dictionary-values="initialValues.dictionaryValues"
      :error="errors.dictionaryValues"
      @update="onDictionaryUpdate"
    />

    <CardImagesManager :card-id="cardId" :initial-images="initialImages" />

    <div class="actions">
      <button class="btn primary" type="submit" :disabled="isSubmitting">Сохранить</button>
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
@media (max-width: 900px) {
  .grid2,
  .grid3 {
    grid-template-columns: 1fr;
  }
}
</style>

