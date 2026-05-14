import { httpDelete, httpGet, postJson } from './http';

/**
 * GET `/files/{id}` — file bytes (use `response.blob()` or `arrayBuffer()`).
 * Session cookie is sent via `credentials: 'include'` in `httpRequest`.
 */
export async function getFileById(id: number): Promise<Response> {
  return httpGet(`/files/${id}`);
}

/**
 * POST `/files/batch` with JSON body: array of file ids, e.g. `[1, 2]`.
 */
export async function getFilesBatch(ids: number[]): Promise<Response> {
  return postJson('/files/batch', ids);
}

/**
 * DELETE `/files/{id}`.
 */
export async function deleteFileById(id: number): Promise<Response> {
  return httpDelete(`/files/${id}`);
}
