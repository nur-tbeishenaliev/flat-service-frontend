import type { ObjectStatus, UserResponseDto } from './buyRequest.types';

export type { ObjectStatus, UserResponseDto };

export { BuyRequestStatusLabels as SellRequestStatusLabels } from './buyRequest.types';

export type SellRequestDto = {
  id: number;
  description: string;
  status: string;
  createdBy?: UserResponseDto | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  userForProcess?: UserResponseDto | null;
};

export type SellRequestCreateDto = {
  id?: number;
  description: string;
  status: string;
  userForProcess?: number | null;
};

export type SellRequestSearch = {
  keyWord?: string | null;
  status?: string | null;
  sortBy?: string;
  sortDir?: 'asc' | 'desc';
  page?: number;
  size?: number;
};

export type PageResponse<T> = {
  content: T[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  empty: boolean;
  numberOfElements: number;
};
