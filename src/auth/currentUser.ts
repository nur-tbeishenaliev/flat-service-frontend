import type { CurrentUserDto } from '../types/auth.types';

const CURRENT_USER_KEY = 'flatService.currentUser';

let cached: CurrentUserDto | null = null;

export function getCurrentUser(): CurrentUserDto | null {
  if (cached) return cached;
  const raw = localStorage.getItem(CURRENT_USER_KEY);
  if (!raw) return null;
  try {
    cached = JSON.parse(raw) as CurrentUserDto;
    return cached;
  } catch {
    return null;
  }
}

export function setCurrentUser(user: CurrentUserDto): void {
  cached = user;
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
}

export function clearCurrentUser(): void {
  cached = null;
  localStorage.removeItem(CURRENT_USER_KEY);
}
