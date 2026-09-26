import { apiClient } from './axios-client';

export interface AddTeamMemberPayload {
  name: string;
  email: string;
  password?: string;
  role?: string;
  phoneNumber?: string;
}

export const superAdminApi = {
  getDashboardMetrics: async () => {
    const { data } = await apiClient.get('/superadmin/dashboard');
    return data;
  },

  getAllTenants: async () => {
    const { data } = await apiClient.get('/superadmin/tenants');
    return data;
  },

  toggleTenantStatus: async (tenantId: string, status: 'ACTIVE' | 'INACTIVE') => {
    const { data } = await apiClient.patch(`/superadmin/tenants/${tenantId}/status`, { status });
    return data;
  },

  deleteAllTenants: async () => {
    const { data } = await apiClient.delete('/superadmin/tenants');
    return data;
  },

  deleteTenant: async (tenantId: string) => {
    const { data } = await apiClient.delete(`/superadmin/tenants/${tenantId}`);
    return data;
  },

  syncTenantModules: async (tenantId: string) => {
    const { data } = await apiClient.post(`/superadmin/tenants/${tenantId}/sync-modules`);
    return data;
  },

  syncTenantExpiry: async (tenantId: string) => {
    const { data } = await apiClient.post(`/superadmin/tenants/${tenantId}/sync-expiry`);
    return data;
  },

  syncTenantExpiryWithXendit: async (tenantId: string) => {
    const { data } = await apiClient.post(`/superadmin/tenants/${tenantId}/sync-expiry`);
    return data;
  },

  getInternalTeam: async () => {
    const { data } = await apiClient.get('/superadmin/team');
    return data;
  },

  addInternalTeamMember: async (payload: AddTeamMemberPayload) => {
    const { data } = await apiClient.post('/superadmin/team', payload);
    return data;
  },

  getAllInvoices: async () => {
    const { data } = await apiClient.get('/superadmin/invoices');
    return data;
  },

  cancelInvoice: async (invoiceId: string, reason?: string) => {
    const { data } = await apiClient.post(`/superadmin/invoices/${invoiceId}/cancel`, { reason });
    return data;
  },

  getAuditLogs: async () => {
    const { data } = await apiClient.get('/superadmin/audit-logs');
    return data;
  },

  getPaymentConfig: async () => {
    const { data } = await apiClient.get('/superadmin/payment-config');
    return data;
  },

  updatePaymentConfig: async (payload: any) => {
    const { data } = await apiClient.post('/superadmin/payment-config', payload);
    return data;
  },
};
