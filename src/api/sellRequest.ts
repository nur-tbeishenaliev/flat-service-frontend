import { httpDelete, httpGet, postJson, putJson } from './http';
import type {
  PageResponse,
  SellRequestCreateDto,
  SellRequestDto,
  SellRequestSearch,
} from '../types/sellRequest.types';

export async function getSellRequest(id: number): Promise<Response> {
  return httpGet(`/sell-request/${id}`);
}

export async function createSellRequest(payload: SellRequestCreateDto): Promise<Response> {
  return postJson('/sell-request', payload);
}

export async function updateSellRequest(id: number, payload: SellRequestCreateDto): Promise<Response> {
  return putJson(`/sell-request/${id}`, payload);
}

export async function deleteSellRequest(id: number): Promise<Response> {
  return httpDelete(`/sell-request/${id}`);
}

export async function searchSellRequests(req: SellRequestSearch): Promise<Response> {
  return postJson('/sell-request/search', req);
}

export async function parseSellRequest(res: Response): Promise<SellRequestDto | null> {
  if (!res.ok) return null;
  return (await res.json()) as SellRequestDto;
}

export async function parseSellRequestPage(res: Response): Promise<PageResponse<SellRequestDto> | null> {
  if (!res.ok) return null;
  return (await res.json()) as PageResponse<SellRequestDto>;
}
