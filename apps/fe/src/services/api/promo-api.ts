import { apiClient } from './axios-client';

export interface PromoCouponItem {
  id: string;
  code: string;
  title: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: number;
  minTransaction: number;
  maxDiscountAmount: number;
  maxUsageLimit: number;
  currentUsageCount: number;
  validFrom?: string;
  validUntil?: string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const promoCouponApi = {
  validateCoupon: async (code: string, amount: number, tenantId?: string) => {
    const { data } = await apiClient.get('/promo-coupons/validate', {
      params: { code, amount, tenantId },
    });
    return data;
  },

  getActiveCoupons: async (): Promise<PromoCouponItem[]> => {
    const { data } = await apiClient.get('/promo-coupons');
    return data;
  },

  getAllCoupons: async (): Promise<PromoCouponItem[]> => {
    const { data } = await apiClient.get('/promo-coupons/all');
    return data;
  },

  createCoupon: async (payload: any): Promise<PromoCouponItem> => {
    const { data } = await apiClient.post('/promo-coupons', payload);
    return data;
  },

  updateCoupon: async (id: string, payload: any): Promise<PromoCouponItem> => {
    const { data } = await apiClient.put(`/promo-coupons/${id}`, payload);
    return data;
  },

  deleteCoupon: async (id: string): Promise<{ success: boolean; message: string }> => {
    const { data } = await apiClient.delete(`/promo-coupons/${id}`);
    return data;
  },
};
