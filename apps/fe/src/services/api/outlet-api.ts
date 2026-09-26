import { apiClient } from './axios-client';

export interface OutletItem {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  address?: string;
  city?: string;
  phoneNumber?: string;
  timezone: string;
  isMain: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOutletPayload {
  code: string;
  name: string;
  address?: string;
  city?: string;
  phoneNumber?: string;
  timezone?: string;
  isMain?: boolean;
  isActive?: boolean;
}

export interface UpdateOutletPayload {
  name?: string;
  address?: string;
  city?: string;
  phoneNumber?: string;
  timezone?: string;
  isMain?: boolean;
  isActive?: boolean;
}

export const outletApi = {
  getTenantOutlets: async (): Promise<{ outlets: OutletItem[]; maxOutlets: number }> => {
    const response = await apiClient.get('/outlets');
    return response.data;
  },

  getAllOutletsForSuperAdmin: async (): Promise<OutletItem[]> => {
    const response = await apiClient.get('/outlets/all');
    return response.data;
  },

  createOutlet: async (payload: CreateOutletPayload): Promise<OutletItem> => {
    const response = await apiClient.post('/outlets', payload);
    return response.data;
  },

  updateOutlet: async (id: string, payload: UpdateOutletPayload): Promise<OutletItem> => {
    const response = await apiClient.put(`/outlets/${id}`, payload);
    return response.data;
  },

  deleteOutlet: async (id: string): Promise<{ success: boolean; message: string }> => {
    const response = await apiClient.delete(`/outlets/${id}`);
    return response.data;
  },
};
