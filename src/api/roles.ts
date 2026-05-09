import { httpRequest } from './http';

export type Role = {
  id: number;
  description: string;
};

export async function getRoles(): Promise<Response> {
  return httpRequest('/roles', { method: 'GET' });
}

