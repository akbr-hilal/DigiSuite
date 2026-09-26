import { apiClient } from './axios-client';

export interface RolePermissionItem {
  id: string;
  roleId: string;
  moduleCode: string;
  permissionKey: string;
  isAllowed: boolean;
}

export interface RoleItem {
  id: string;
  code: string;
  name: string;
  description?: string;
  isSystemDefault: boolean;
  permissions?: RolePermissionItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateRolePayload {
  code: string;
  name: string;
  description?: string;
}

export const roleApi = {
  getAllRoles: async (): Promise<RoleItem[]> => {
    const { data } = await apiClient.get('/roles');
    return data;
  },

  getRoleById: async (id: string): Promise<RoleItem> => {
    const { data } = await apiClient.get(`/roles/${id}`);
    return data;
  },

  createRole: async (payload: CreateRolePayload): Promise<RoleItem> => {
    const { data } = await apiClient.post('/roles', payload);
    return data;
  },

  deleteRole: async (id: string): Promise<{ success: boolean; message: string }> => {
    const { data } = await apiClient.delete(`/roles/${id}`);
    return data;
  },

  updateRolePermissions: async (
    id: string,
    permissions: Array<{ moduleCode: string; permissionKey: string; isAllowed: boolean }>
  ): Promise<RoleItem> => {
    const { data } = await apiClient.put(`/roles/${id}/permissions`, { permissions });
    return data;
  },
};
