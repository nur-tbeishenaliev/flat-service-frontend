import { clearCurrentUser } from './currentUser';

const SESSION_KEY = 'flatService.session';

export function hasSession(): boolean {
  return localStorage.getItem(SESSION_KEY) === '1';
}

export function setSessionPresent(): void {
  localStorage.setItem(SESSION_KEY, '1');
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
  clearCurrentUser();
}
