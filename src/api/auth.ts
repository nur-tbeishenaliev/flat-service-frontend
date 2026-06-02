import { httpGet, postFormLogin } from './http';
import type { CurrentUserDto } from '../types/auth.types';

export type LoginRequest = {
  username: string;
  password: string;
};

export async function login(req: LoginRequest): Promise<Response> {
  const body = new URLSearchParams({
    username: req.username,
    password: req.password,
  }).toString();
  return postFormLogin(body);
}

/** Текущий пользователь по сессии (JSESSIONID). */
export async function fetchCurrentUser(): Promise<Response> {
  return httpGet('/users/me');
}

export async function parseCurrentUser(res: Response): Promise<CurrentUserDto | null> {
  if (!res.ok) return null;
  return (await res.json()) as CurrentUserDto;
}

