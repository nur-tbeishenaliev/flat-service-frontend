import axios from 'axios';
import type { CardImageItem, CardListItem } from './cards';
import type { CardRequestDto } from '../types/card.types';

const DEFAULT_BASE_URL = '/flat-service';

export const api = axios.create({
  baseURL: (import.meta.env.VITE_API_BASE_URL as string | undefined) || DEFAULT_BASE_URL,
  withCredentials: true,
});

export async function createCard(dto: CardRequestDto, images: File[]): Promise<void> {
  const formData = new FormData();
  formData.append('cardRequest', new Blob([JSON.stringify(dto)], { type: 'application/json' }));
  for (const file of images) {
    formData.append('images', file);
  }

  await api.post('/cards', formData);
}

export async function updateCard(id: number, dto: CardRequestDto): Promise<void> {
  await api.put(`/cards/${id}`, dto, {
    headers: { 'Content-Type': 'application/json' },
  });
}

export async function addImage(cardId: number, file: File): Promise<void> {
  const formData = new FormData();
  formData.append('file', file);
  await api.post(`/cards/${cardId}/image`, formData);
}

/** Загружает несколько фото (по одному запросу на файл, как в API). */
export async function addImages(cardId: number, files: File[]): Promise<void> {
  for (const file of files) {
    await addImage(cardId, file);
  }
}

export async function deleteCard(cardId: number): Promise<void> {
  await api.delete(`/cards/${cardId}`);
}

export async function deleteImage(cardId: number, imageId: number): Promise<void> {
  await api.delete(`/cards/${cardId}/image/${imageId}`);
}

/** Обновляет список фото с сервера (если доступен GET /cards/{id}). */
export async function fetchCardImages(cardId: number): Promise<CardImageItem[]> {
  try {
    const { data } = await api.get<CardListItem>(`/cards/${cardId}`);
    return data.images ?? [];
  } catch {
    return [];
  }
}

