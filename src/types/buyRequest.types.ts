import type { ObjectStatus } from './card.types';

export type { ObjectStatus };

export const BuyRequestStatusLabels: Record<ObjectStatus, string> = {
  ACTIVE: 'Активный',
  COMPLETED: 'Завершенный',
  CANCELED: 'Отменен',
  IN_ARCHIVE: 'В архиве',
};

/** Дополнительные статусы для бейджей (если приходят с бэкенда). */
export const BuyRequestWorkflowStatusLabels: Record<string, string> = {
  PENDING: 'Ожидает',
  IN_PROGRESS: 'В работе',
  DONE: 'Выполнено',
  REJECTED: 'Отклонено',
};

export type UserResponseDto = {
  id: number;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
};

export type BuyRequestDto = {
  id: number;
  description: string;
  status: string;
  createdBy?: UserResponseDto | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  userForProcess?: UserResponseDto | null;
};

export type BuyRequestCreateDto = {
  id?: number;
  description: string;
  status: string;
  userForProcess?: number | null;
};

export type BuyRequestSearch = {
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
