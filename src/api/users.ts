import { httpDelete, postJson } from './http';

export type SortOrder = 'asc' | 'desc';

export type UserListItem = {
  id: number;
  username: string;
  roleDescription: string;
  firstName: string | null;
  lastName: string | null;
  contactInfo: ContactInfo | null;
  isAccountNonLocked: boolean;
};

export type ContactInfo = {
  id: number | null;
  phoneNumber: string | null;
  email: string | null;
  other: string | null;
};

export type ContactInfoRequest = Omit<ContactInfo, 'id'>;

export type PageResponse<T> = {
  content: T[];
  number: number; // current page
  size: number; // page size
  totalElements: number;
  totalPages: number;
  first: boolean;
  last: boolean;
  empty: boolean;
  numberOfElements: number;
};

export type UserSearchRequest = {
  username: string | null;
  page: number;
  pageSize: number;
  sortBy: string;
  sortOrder: SortOrder;
};

export async function searchUsers(req: UserSearchRequest): Promise<Response> {
  return postJson('/users/search', req);
}

export type UserUpsert = {
  id?: number;
  username: string;
  password?: string;
  firstName: string | null;
  lastName: string | null;
  roleId: number;
  contactInfo: ContactInfo;
  isAccountNonLocked: boolean;
};

export type UserRegisterRequest = {
  username: string;
  password: string;
  firstName: string | null;
  lastName: string | null;
  roleId: number;
  contactInfo: ContactInfoRequest;
};

export async function createUser(payload: UserUpsert): Promise<Response> {
  return postJson('/users', payload);
}

export async function updateUser(payload: UserUpsert): Promise<Response> {
  return postJson('/users', payload);
}

export async function registerUser(payload: UserRegisterRequest): Promise<Response> {
  return postJson('/users/register', payload);
}

export async function deleteUser(id: number): Promise<Response> {
  return httpDelete(`/users/${id}`);
}

