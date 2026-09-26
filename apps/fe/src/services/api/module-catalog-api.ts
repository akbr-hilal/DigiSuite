import { apiClient } from './axios-client';

export interface ModulePermissionItem {
  key: string;
  label: string;
}

export interface ModuleCatalogItem {
  id: string;
  code: string;
  name: string;
  subtitle?: string;
  description: string;
  iconName: string;
  badge?: string;
  status: 'ACTIVE' | 'COMING_SOON' | 'MAINTENANCE' | 'INACTIVE';
  isComingSoon?: boolean;
  priceIdrMonthly: number;
  allowedRoles: string[];
  featureFlags?: Record<string, boolean>;
  permissions?: ModulePermissionItem[];
  sortOrder?: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const moduleCatalogApi = {
  getActiveModules: async (): Promise<ModuleCatalogItem[]> => {
    const { data } = await apiClient.get('/module-catalog');
    return data;
  },

  getAllModules: async (): Promise<ModuleCatalogItem[]> => {
    const { data } = await apiClient.get('/module-catalog/all');
    return data;
  },

  createModule: async (payload: any): Promise<ModuleCatalogItem> => {
    const { data } = await apiClient.post('/module-catalog', payload);
    return data;
  },

  updateModule: async (id: string, payload: any): Promise<ModuleCatalogItem> => {
    const { data } = await apiClient.put(`/module-catalog/${id}`, payload);
    return data;
  },

  deleteModule: async (id: string): Promise<{ success: boolean; message: string }> => {
    const { data } = await apiClient.delete(`/module-catalog/${id}`);
    return data;
  },
};
