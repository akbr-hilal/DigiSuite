import { SetMetadata } from '@nestjs/common';

export type UserRole = 'SUPERADMIN' | 'OWNER' | 'ADMIN' | 'KASIR' | 'GUDANG' | 'FINANCE';

export const ROLES_KEY = 'roles';
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
