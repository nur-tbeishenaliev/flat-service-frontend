import { clearSession } from '../auth/session';

export const AUTH_UNAUTHORIZED_EVENT = 'flatService:unauthorized';
export const API_ERROR_EVENT = 'flatService:apiError';

// Default is relative so Vite dev proxy can avoid CORS:
// `/flat-service` -> proxied to `http://localhost:8080/flat-service`
const DEFAULT_BASE_URL = '/flat-service';

type BackendErrorModel = {
  status?: number;
  error?: string;
  message?: string;
  path?: string;
};

async function tryExtractBackendMessage(res: Response): Promise<string | undefined> {
  try {
    // Never consume the original response body — only read from a clone.
    const clone = res.clone();
    const parsed = JSON.parse(await clone.text()) as BackendErrorModel;
    if (typeof parsed?.message === 'string' && parsed.message.trim()) {
      return parsed.message;
    }
  } catch {
    // ignore clone/parse errors
  }
  return undefined;
}

function baseUrl(): string {
  return import.meta.env.VITE_API_BASE_URL || DEFAULT_BASE_URL;
}

function buildUrl(path: string): string {
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  const root = baseUrl().replace(/\/+$/, '');
  const p = path.startsWith('/') ? path : `/${path}`;
  return `${root}${p}`;
}

export async function httpRequest(path: string, options: RequestInit = {}): Promise<Response> {
  const res = await fetch(buildUrl(path), {
    credentials: 'include',
    ...options,
    headers: {
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    const message = await tryExtractBackendMessage(res);
    if (message) {
      // Attach for callers (so they don't have to read the body again).
      (res as Response & { __apiErrorMessage?: string }).__apiErrorMessage = message;

      window.dispatchEvent(
        new CustomEvent(API_ERROR_EVENT, {
          detail: { status: res.status, message },
        }),
      );
    }
  }

  if (res.status === 401) {
    clearSession();
    window.dispatchEvent(new Event(AUTH_UNAUTHORIZED_EVENT));
  }

  return res;
}

export async function postForm(path: string, formBodyString = ''): Promise<Response> {
  return httpRequest(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formBodyString,
  });
}

export async function postFormLogin(formBodyString = ''): Promise<Response> {
  return httpRequest('/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: formBodyString,
  });
}

export async function postJson(path: string, data: unknown): Promise<Response> {
  return httpRequest(path, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
}

export async function putJson(path: string, data: unknown): Promise<Response> {
  return httpRequest(path, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });
}

export async function httpDelete(path: string): Promise<Response> {
  return httpRequest(path, { method: 'DELETE' });
}

export async function httpGet(path: string): Promise<Response> {
  return httpRequest(path, { method: 'GET' });
}

