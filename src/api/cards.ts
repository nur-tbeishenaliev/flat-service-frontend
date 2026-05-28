import { postJson } from './http';

/** Один элемент в списке значений словаря (как на бэке). */
export type DictionaryValueItem = {
  id: number;
  name: string;
};

/**
 * `dictionaryValues` в теле POST — это Map (в JSON — объект):
 * ключ — строка (тип словаря: REGION, DISTRICT, STATE, SERIES, …),
 * значение — список объектов `{ id, name }`.
 */
export type CardSearchDictionaryValues = Record<string, DictionaryValueItem[]>;

/** @deprecated используйте DictionaryValueItem */
export type DictEntry = DictionaryValueItem;

export type CardSearchRequest = {
  keyWord: string | null;
  roomAmount: number | null;
  currencyType: string | null;
  status: string | null;
  maxPrice: number | null;
  minPrice: number | null;
  dictionaryValues: CardSearchDictionaryValues | null;
  sortBy: string;
  sortDir: string;
  page: number;
  size: number;
};

export type CardImageItem = {
  id: number;
  fileName: string;
};

export type CardListItem = {
  id: number;
  description: string | null;
  price: number | null;
  currencyType: string | null;
  offerType: string | null;
  floor: number | null;
  objectSize: string | null;
  amountOfRooms: number | null;
  utilities: string | null;
  address: string | null;
  status: string | null;
  createdAt?: string;
  updatedAt?: string;
  images?: CardImageItem[];
  ownerInfo?: unknown;
  createdBy?: unknown;
  dictionaryValues?: Record<string, unknown>;
};

export type CardSearchPageResponse = {
  content: CardListItem[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
  empty: boolean;
  numberOfElements: number;
};

export async function searchCards(body: CardSearchRequest): Promise<Response> {
  return postJson('/cards/search', body);
}
