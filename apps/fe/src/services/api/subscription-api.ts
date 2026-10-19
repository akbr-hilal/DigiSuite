import { apiClient } from './axios-client';

export interface SubscriptionData {
  id: string;
  tenantId: string;
  planId: string;
  status: 'TRIAL' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
  isTrial?: boolean;
  billingCycle: 'MONTHLY' | 'YEARLY';
  trialEndsAt?: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  extraOutlets?: number;
  extraUsers?: number;
  plan?: {
    id: string;
    code: string;
    name: string;
    priceMonthly: number;
    priceYearly: number;
    isTrial?: boolean;
    durationDays?: number;
    description?: string;
    maxOutlets?: number;
    maxEmployees?: number;
    includedModules?: string[];
  };
}

export interface SubscriptionInvoiceData {
  id: string;
  tenantId: string;
  subscriptionId: string;
  planId: string;
  invoiceNumber: string;
  amount: number;
  discountAmount: number;
  totalAmount: number;
  status: 'PENDING' | 'PAID' | 'EXPIRED' | 'FAILED' | 'CANCELLED';
  dueDate?: string;
  billingPeriodStart?: string;
  billingPeriodEnd?: string;
  paymentGateway?: string;
  paymentLinkId?: string;
  paymentLinkUrl?: string;
  paymentReferenceCode?: string;
  voucherCode?: string;
  itemType?: 'TIER_PLAN' | 'MODULE_ADDON' | 'ADDON_OUTLET' | 'ADDON_USER';
  itemQuantity?: number;
  itemMetadata?: Record<string, any>;
  paidAt?: string;
  createdAt: string;
  plan?: {
    name: string;
  };
}

export interface CheckoutSubscriptionPayload {
  checkoutType?: 'TIER_PLAN' | 'MODULE_ADDON' | 'ADDON_OUTLET' | 'ADDON_USER';
  planCode?: string;
  moduleCode?: string;
  quantity?: number;
  billingCycle: 'MONTHLY' | 'YEARLY';
  voucherCode?: string;
}

export const subscriptionApi = {
  getCurrentSubscription: async (): Promise<SubscriptionData> => {
    const response = await apiClient.get('/subscription/current');
    return response.data;
  },

  getActiveModuleSubscriptions: async (): Promise<any[]> => {
    const response = await apiClient.get('/subscription/active-modules');
    return response.data;
  },

  getInvoices: async (): Promise<SubscriptionInvoiceData[]> => {
    const response = await apiClient.get('/subscription/invoices');
    return response.data;
  },

  checkout: async (payload: CheckoutSubscriptionPayload) => {
    const response = await apiClient.post('/subscription/checkout', payload);
    return response.data;
  },

  syncInvoice: async (invoiceId: string) => {
    const response = await apiClient.post(`/subscription/invoices/${invoiceId}/sync`);
    return response.data;
  },

  cancelSubscription: async () => {
    const response = await apiClient.post('/subscription/cancel');
    return response.data;
  },

  cancelInvoice: async (invoiceId: string) => {
    const response = await apiClient.post(`/subscription/invoices/${invoiceId}/cancel`);
    return response.data;
  },
};
