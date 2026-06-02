import type { CardImageItem, CardListItem } from '../api/cards';
import type {
  CardDictionaryValuesDto,
  CardRequestDto,
  CurrencyType,
  ObjectStatus,
  OfferType,
  OwnerInfoDto,
} from '../types/card.types';

const CARD_EDIT_STORAGE_PREFIX = 'card-edit-';
const CARD_EDIT_IMAGES_PREFIX = 'card-edit-images-';
const CARD_EDIT_META_PREFIX = 'card-edit-meta-';

export type CardEditMeta = {
  createdByUserId: number | null;
};

export function cardEditStorageKey(cardId: number): string {
  return `${CARD_EDIT_STORAGE_PREFIX}${cardId}`;
}

export function cardEditImagesStorageKey(cardId: number): string {
  return `${CARD_EDIT_IMAGES_PREFIX}${cardId}`;
}

export function saveCardEditImages(cardId: number, images: CardImageItem[]): void {
  sessionStorage.setItem(cardEditImagesStorageKey(cardId), JSON.stringify(images));
}

export function loadCardEditImages(cardId: number): CardImageItem[] {
  const raw = sessionStorage.getItem(cardEditImagesStorageKey(cardId));
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as CardImageItem[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCardEditDraft(cardId: number, dto: CardRequestDto): void {
  sessionStorage.setItem(cardEditStorageKey(cardId), JSON.stringify(dto));
}

export function cardEditMetaStorageKey(cardId: number): string {
  return `${CARD_EDIT_META_PREFIX}${cardId}`;
}

export function saveCardEditMeta(cardId: number, meta: CardEditMeta): void {
  sessionStorage.setItem(cardEditMetaStorageKey(cardId), JSON.stringify(meta));
}

export function loadCardEditMeta(cardId: number): CardEditMeta | null {
  const raw = sessionStorage.getItem(cardEditMetaStorageKey(cardId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CardEditMeta;
  } catch {
    return null;
  }
}

export function loadCardEditDraft(cardId: number): CardRequestDto | null {
  const raw = sessionStorage.getItem(cardEditStorageKey(cardId));
  if (!raw) return null;
  try {
    return JSON.parse(raw) as CardRequestDto;
  } catch {
    return null;
  }
}

function asCurrencyType(value: string | null | undefined): CurrencyType {
  return value === 'DOLLAR' ? 'DOLLAR' : 'SOM';
}

function asOfferType(value: string | null | undefined): OfferType {
  return value === 'RENT' ? 'RENT' : 'SALE';
}

function asObjectStatus(value: string | null | undefined): ObjectStatus {
  if (value === 'COMPLETED' || value === 'CANCELED' || value === 'IN_ARCHIVE') return value;
  return 'ACTIVE';
}

function normalizeOwnerInfo(raw: unknown): OwnerInfoDto {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const contactRaw =
    o.contactInfo && typeof o.contactInfo === 'object' ? (o.contactInfo as Record<string, unknown>) : o;

  const ownerId = typeof o.id === 'number' ? o.id : null;
  const contactId = typeof contactRaw.id === 'number' ? contactRaw.id : null;

  return {
    id: ownerId,
    firstName: typeof o.firstName === 'string' ? o.firstName : '',
    lastName: typeof o.lastName === 'string' ? o.lastName : '',
    contactInfo: {
      id: contactId,
      phoneNumber:
        typeof contactRaw.phoneNumber === 'string'
          ? contactRaw.phoneNumber
          : typeof o.phoneNumber === 'string'
            ? o.phoneNumber
            : '',
      email:
        typeof contactRaw.email === 'string' ? contactRaw.email : typeof o.email === 'string' ? o.email : '',
      other: typeof contactRaw.other === 'string' ? contactRaw.other : '',
    },
  };
}

function normalizeDictionaryValues(raw: unknown): CardDictionaryValuesDto {
  if (!raw || typeof raw !== 'object') return {};
  const out: CardDictionaryValuesDto = {};

  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(val)) {
      const first = val[0];
      if (first && typeof first === 'object' && first !== null && 'id' in first && 'name' in first) {
        const item = first as { id: unknown; name: unknown };
        out[key] = { id: Number(item.id), name: String(item.name) };
      }
      continue;
    }
    if (val && typeof val === 'object' && 'id' in val && 'name' in val) {
      const item = val as { id: unknown; name: unknown };
      out[key] = { id: Number(item.id), name: String(item.name) };
    }
  }

  return out;
}

export function cardListItemToRequestDto(row: CardListItem): CardRequestDto {
  return {
    description: row.description ?? '',
    price: row.price ?? 1,
    currencyType: asCurrencyType(row.currencyType),
    offerType: asOfferType(row.offerType),
    floor: row.floor ?? 1,
    objectSize: row.objectSize ?? '',
    amountOfRooms: row.amountOfRooms ?? 1,
    utilities: row.utilities ?? '',
    address: row.address ?? '',
    ownerInfo: normalizeOwnerInfo(row.ownerInfo),
    status: asObjectStatus(row.status),
    dictionaryValues: normalizeDictionaryValues(row.dictionaryValues),
  };
}
