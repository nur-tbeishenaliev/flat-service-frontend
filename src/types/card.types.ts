export type CurrencyType = 'SOM' | 'DOLLAR';
export type OfferType = 'SALE' | 'RENT';
export type ObjectStatus = 'ACTIVE' | 'COMPLETED' | 'CANCELED' | 'IN_ARCHIVE';

export const CurrencyTypeLabels: Record<CurrencyType, string> = {
  SOM: 'сом',
  DOLLAR: '$',
};

export const OfferTypeLabels: Record<OfferType, string> = {
  SALE: 'Продажа',
  RENT: 'Аренда',
};

export const ObjectStatusLabels: Record<ObjectStatus, string> = {
  ACTIVE: 'Активный',
  COMPLETED: 'Завершенный',
  CANCELED: 'Отменен',
  IN_ARCHIVE: 'В архиве',
};

export type DictionaryValueDto = { id: number; name: string };
export type CardDictionaryValuesDto = Record<string, DictionaryValueDto>;

export type OwnerContactInfoDto = {
  id: number | null;
  phoneNumber: string;
  email: string;
  other: string;
};

export type OwnerInfoDto = {
  id: number | null;
  firstName: string;
  lastName: string;
  contactInfo: OwnerContactInfoDto;
};

export type CardRequestDto = {
  description: string;
  price: number;
  currencyType: CurrencyType;
  offerType: OfferType;
  floor: number;
  objectSize: string;
  amountOfRooms: number;
  utilities: string;
  address: string;
  ownerInfo: OwnerInfoDto;
  status: ObjectStatus;
  dictionaryValues: CardDictionaryValuesDto;
};

