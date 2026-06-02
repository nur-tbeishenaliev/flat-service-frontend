import type { CardListItem } from '../api/cards';
import type { CurrentUserDto } from '../types/auth.types';

export function parseCreatedByUserId(createdBy: unknown): number | null {
  if (!createdBy || typeof createdBy !== 'object') return null;
  const id = (createdBy as { id?: unknown }).id;
  return typeof id === 'number' ? id : null;
}

export function isAdminUser(user: CurrentUserDto | null | undefined): boolean {
  if (!user) return false;
  if (user.admin === true) return true;
  const role = (user.role ?? user.roleDescription ?? '').toUpperCase();
  return role === 'ADMIN' || role.includes('ADMIN');
}

/** Редактирование и удаление: админ или автор объявления (createdBy). */
export function canManageCard(user: CurrentUserDto | null | undefined, card: CardListItem): boolean {
  if (!user) return false;
  if (isAdminUser(user)) return true;
  const authorId = parseCreatedByUserId(card.createdBy);
  return authorId != null && authorId === user.id;
}

/** Контакты владельца (телефон, email и т.д.): те же правила. */
export function canViewOwnerContacts(
  user: CurrentUserDto | null | undefined,
  card: CardListItem,
): boolean {
  return canManageCard(user, card);
}
