import { apiClient } from './axios-client';

export interface SubscriptionPlanItem {
  id: string;
  code: string;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  isTrial: boolean;
  durationDays: number;
  gracePeriodDays: number;
  maxOutlets: number;
  maxEmployees: number;
  maxUsers?: number;
  maxProducts: number;
  includedModules: string[];
  description?: string;
  isPopular?: boolean;
  discountPercentage?: number;
  badgeText?: string;
  features?: string[];
  notes?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const subscriptionPlanApi = {
  getActivePlans: async (): Promise<SubscriptionPlanItem[]> => {
    const { data } = await apiClient.get('/subscription-plans');
    return data;
  },

  getAllPlans: async (): Promise<SubscriptionPlanItem[]> => {
    const { data } = await apiClient.get('/subscription-plans/all');
    return data;
  },

  createPlan: async (payload: any): Promise<SubscriptionPlanItem> => {
    const { data } = await apiClient.post('/subscription-plans', payload);
    return data;
  },

  updatePlan: async (id: string, payload: any): Promise<SubscriptionPlanItem> => {
    const { data } = await apiClient.put(`/subscription-plans/${id}`, payload);
    return data;
  },

  deletePlan: async (id: string): Promise<{ success: boolean; message: string }> => {
    const { data } = await apiClient.delete(`/subscription-plans/${id}`);
    return data;
  },
};
