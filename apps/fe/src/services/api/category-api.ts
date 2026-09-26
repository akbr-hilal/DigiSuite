import { apiClient } from './axios-client';

export interface BusinessCategoryItem {
  id: string;
  name: string;
  code: string;
  description?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const categoryApi = {
  /**
   * Get active business categories (For Tenant Registrations & Tenant Profile Settings)
   */
  getActiveCategories: async (): Promise<BusinessCategoryItem[]> => {
    const { data } = await apiClient.get('/business-categories');
    return data;
  },

  /**
   * Get all categories including inactive ones (SuperAdmin FE Internal)
   */
  getAllCategories: async (): Promise<BusinessCategoryItem[]> => {
    const { data } = await apiClient.get('/business-categories/all');
    return data;
  },

  /**
   * Create a new business category (SuperAdmin FE Internal)
   */
  createCategory: async (payload: { name: string; code?: string; description?: string; isActive?: boolean }): Promise<BusinessCategoryItem> => {
    const { data } = await apiClient.post('/business-categories', payload);
    return data;
  },

  /**
   * Update an existing business category (SuperAdmin FE Internal)
   */
  updateCategory: async (id: string, payload: { name?: string; code?: string; description?: string; isActive?: boolean }): Promise<BusinessCategoryItem> => {
    const { data } = await apiClient.put(`/business-categories/${id}`, payload);
    return data;
  },

  /**
   * Delete a business category (SuperAdmin FE Internal)
   */
  deleteCategory: async (id: string): Promise<{ success: boolean; message: string }> => {
    const { data } = await apiClient.delete(`/business-categories/${id}`);
    return data;
  },
};
