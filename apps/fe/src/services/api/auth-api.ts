import { apiClient } from './axios-client';

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe?: boolean;
  deviceInfo?: string;
  turnstileToken?: string;
  name?: string;
  provider?: string;
}

export interface RegisterOwnerPayload {
  name: string;
  email: string;
  password: string;
  phoneNumber?: string;
  turnstileToken?: string;
  provider?: string;
}

export interface SetupTenantPayload {
  ownerId: string;
  tenantName: string;
  code?: string;
  slug?: string;
  businessType?: string;
  businessCategory?: string;
  waNumber: string;
  initialStoreName: string;
  initialStoreCode?: string;
  initialStoreAddress?: string;
  initialStoreCity?: string;
}

export const authApi = {
  login: async (payload: LoginPayload) => {
    const { data } = await apiClient.post('/auth/login', payload);
    return data;
  },

  changePassword: async (payload: { oldPassword: string; newPassword: string }) => {
    const { data } = await apiClient.post('/auth/change-password', payload);
    return data;
  },

  registerOwner: async (payload: RegisterOwnerPayload) => {
    const { data } = await apiClient.post('/auth/register-owner', payload);
    return data;
  },

  setupTenant: async (payload: SetupTenantPayload) => {
    const { data } = await apiClient.post('/auth/setup-tenant', payload);
    return data;
  },

  logout: async (refreshToken?: string) => {
    const { data } = await apiClient.post('/auth/logout', { refreshToken });
    return data;
  },

  refreshSession: async (refreshToken: string) => {
    const { data } = await apiClient.post('/auth/refresh', { refreshToken });
    return data;
  },

  verifyEmail: async (payload: { token?: string; code?: string; email?: string }) => {
    const { data } = await apiClient.post('/auth/verify-email', payload);
    return data;
  },

  resendVerification: async (email: string) => {
    const { data } = await apiClient.post('/auth/resend-verification', { email });
    return data;
  },
};
