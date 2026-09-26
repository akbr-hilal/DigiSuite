import { apiClient } from './axios-client';

export const securityApi = {
  getSecuritySummary: async () => {
    const { data } = await apiClient.get('/security-monitoring/summary');
    return data;
  },

  toggleResolveLog: async (logId: string) => {
    const { data } = await apiClient.patch(`/security-monitoring/resolve/${logId}`);
    return data;
  },
};
