import { apiClient } from './axios-client';

export type MaintenanceModeType = 'BANNER_ONLY' | 'GRACEFUL' | 'HARD_LOCKDOWN';

export interface MaintenanceConfig {
  isActive: boolean;
  mode: MaintenanceModeType;
  title: string;
  message: string;
  estimatedEndTime?: string;
  allowedIps?: string[];
}

export const maintenanceApi = {
  // Public endpoint to get maintenance status
  getStatus: async (): Promise<MaintenanceConfig> => {
    const res = await apiClient.get('/system/maintenance');
    return res.data;
  },

  // SuperAdmin endpoint to update maintenance status
  updateStatus: async (dto: Partial<MaintenanceConfig>): Promise<MaintenanceConfig> => {
    const res = await apiClient.post('/superadmin/system/maintenance', dto);
    return res.data;
  },
};
