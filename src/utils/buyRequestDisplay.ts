import {
  BuyRequestStatusLabels,
  BuyRequestWorkflowStatusLabels,
  type UserResponseDto,
} from '../types/buyRequest.types';
import type { ObjectStatus } from '../types/card.types';

export function formatUserLabel(user: UserResponseDto | null | undefined): string {
  if (!user) return '—';
  const name = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  if (name) return name;
  if (user.username?.trim()) return user.username.trim();
  return `ID ${user.id}`;
}

export function formatUserUsername(user: UserResponseDto | null | undefined): string {
  if (!user) return '—';
  if (user.username?.trim()) return user.username.trim();
  return `ID ${user.id}`;
}

export function statusLabel(status: string | null | undefined): string {
  if (!status) return '—';
  const key = status as ObjectStatus;
  if (key in BuyRequestStatusLabels) return BuyRequestStatusLabels[key];
  if (status in BuyRequestWorkflowStatusLabels) return BuyRequestWorkflowStatusLabels[status];
  return status;
}

export type StatusBadgeTone = 'amber' | 'blue' | 'green' | 'red' | 'gray' | 'neutral';

export function statusBadgeTone(status: string | null | undefined): StatusBadgeTone {
  switch (status) {
    case 'PENDING':
      return 'amber';
    case 'IN_PROGRESS':
      return 'blue';
    case 'DONE':
    case 'COMPLETED':
      return 'green';
    case 'REJECTED':
    case 'CANCELED':
      return 'red';
    case 'IN_ARCHIVE':
      return 'gray';
    case 'ACTIVE':
      return 'blue';
    default:
      return 'neutral';
  }
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('ru-RU', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}
