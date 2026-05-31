import { httpDelete, httpGet, postJson, putJson } from './http';
import type {
  BuyRequestCreateDto,
  BuyRequestDto,
  BuyRequestSearch,
  PageResponse,
} from '../types/buyRequest.types';

export async function getBuyRequest(id: number): Promise<Response> {
  return httpGet(`/buy-request/${id}`);
}

export async function createBuyRequest(payload: BuyRequestCreateDto): Promise<Response> {
  return postJson('/buy-request', payload);
}

export async function updateBuyRequest(id: number, payload: BuyRequestCreateDto): Promise<Response> {
  return putJson(`/buy-request/${id}`, payload);
}

export async function deleteBuyRequest(id: number): Promise<Response> {
  return httpDelete(`/buy-request/${id}`);
}

export async function searchBuyRequests(req: BuyRequestSearch): Promise<Response> {
  return postJson('/buy-request/search', req);
}

export async function parseBuyRequest(res: Response): Promise<BuyRequestDto | null> {
  if (!res.ok) return null;
  return (await res.json()) as BuyRequestDto;
}

export async function parseBuyRequestPage(res: Response): Promise<PageResponse<BuyRequestDto> | null> {
  if (!res.ok) return null;
  return (await res.json()) as PageResponse<BuyRequestDto>;
}
