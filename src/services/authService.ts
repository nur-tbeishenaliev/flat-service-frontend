import { fetchCurrentUser, login as loginApi, parseCurrentUser } from '../api/auth';
import { setCurrentUser } from '../auth/currentUser';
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
  setSessionPresent();

  const meRes = await fetchCurrentUser();
  const me = await parseCurrentUser(meRes);
  if (me) {
    setCurrentUser(me);
  }

  return { ok: true };
}

export async function loadCurrentUserFromSession(): Promise<boolean> {
  const res = await fetchCurrentUser();
  const me = await parseCurrentUser(res);
  if (!me) return false;
  setCurrentUser(me);
  setSessionPresent();
  return true;
}

