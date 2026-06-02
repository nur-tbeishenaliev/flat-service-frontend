/** Текущий пользователь (GET /users/me). */
export type CurrentUserDto = {
  id: number;
  username: string;
  firstName?: string | null;
  lastName?: string | null;
  /** Имя роли, например ADMIN, USER */
  role?: string | null;
  roleDescription?: string | null;
  /** Явный флаг с бэка (предпочтительно) */
  admin?: boolean;
};
