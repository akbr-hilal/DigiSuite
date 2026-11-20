import { apiClient } from './axios-client';

export interface UpdateProfilePayload {
  name?: string;
  email?: string;
  phoneNumber?: string;
  password?: string;
}

export interface TenantReportSettings {
  companyHeaderName?: string;
  documentTitle?: string;
  tagline?: string;
  companyAddress?: string;
  companyContact?: string;
  logoUrl?: string;
  defaultOrientation?: 'landscape' | 'portrait';
  showValuation?: boolean;
  showHealthScore?: boolean;
  preparedByTitle?: string;
  preparedByName?: string;
  approvedByTitle?: string;
  approvedByName?: string;
  footerNotes?: string;
}

export interface UpdateTenantProfilePayload {
  name?: string;
  slug?: string;
  businessCategory?: string;
  whatsappNumber?: string;
  enableTax?: boolean;
  taxPercentage?: number;
  enableServiceCharge?: boolean;
  serviceChargePercentage?: number;
  taxInclusive?: boolean;
  enableDebtPayment?: boolean;
  reportSettings?: TenantReportSettings;
}

export interface TenantProfileData {
  id: string;
  name: string;
  code?: string;
  slug: string;
  businessCategory: string;
  whatsappNumber: string;
  ownerName: string;
  ownerEmail: string;
  status: string;
  enableTax: boolean;
  taxPercentage: number;
  enableServiceCharge: boolean;
  serviceChargePercentage: number;
  taxInclusive: boolean;
  enableDebtPayment: boolean;
  reportSettings?: TenantReportSettings;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phoneNumber?: string;
  role: 'OWNER' | 'ADMIN' | 'KASIR' | 'GUDANG' | 'FINANCE' | 'SUPERADMIN';
  tenantId: string;
  activeModules: string[];
  isEmailVerified: boolean;
  subscriptionStatus?: 'TRIAL' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
  isSubscriptionExpired?: boolean;
  subscriptionPlanName?: string;
  subscriptionEndDate?: string | null;
}

export const profileApi = {
  getProfile: async (): Promise<UserProfile> => {
    const { data } = await apiClient.get('/profile');
    return data;
  },

  updateProfile: async (payload: UpdateProfilePayload) => {
    const { data } = await apiClient.put('/profile', payload);
    return data;
  },

  getTenantProfile: async (): Promise<TenantProfileData> => {
    const { data } = await apiClient.get('/profile/tenant');
    return data;
  },

  updateTenantProfile: async (payload: UpdateTenantProfilePayload) => {
    const { data } = await apiClient.put('/profile/tenant', payload);
    return data;
  },
};
