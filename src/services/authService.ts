import { login as loginApi } from '../api/auth';
import { setSessionPresent } from '../auth/session';

export type LoginCredentials = {
  username: string;
  password: string;
};

export type LoginResult =
  | { ok: true }
  | { ok: false; status: number; message: string };

export async function login(credentials: LoginCredentials): Promise<LoginResult> {
  const res = await loginApi({
    username: credentials.username,
    password: credentials.password,
  });
  if (!res.ok) {
    const message = (res as Response & { __apiErrorMessage?: string }).__apiErrorMessage || '';
    return { ok: false, status: res.status, message };
  }

  // Backend is expected to set JSESSIONID cookie.
  // We only cache a "session present" flag for route guarding.
  setSessionPresent();
  return { ok: true };
}

