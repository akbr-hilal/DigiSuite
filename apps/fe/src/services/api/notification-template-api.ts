import { apiClient } from './axios-client';

export interface NotificationTemplateItem {
  id: string;
  code: string;
  title: string;
  channel: 'WHATSAPP' | 'EMAIL' | 'ALL';
  subject?: string;
  bodyTemplate: string;
  variables?: string[];
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const notificationTemplateApi = {
  getActiveTemplates: async (): Promise<NotificationTemplateItem[]> => {
    const { data } = await apiClient.get('/notification-templates');
    return data;
  },

  getAllTemplates: async (): Promise<NotificationTemplateItem[]> => {
    const { data } = await apiClient.get('/notification-templates/all');
    return data;
  },

  createTemplate: async (payload: any): Promise<NotificationTemplateItem> => {
    const { data } = await apiClient.post('/notification-templates', payload);
    return data;
  },

  updateTemplate: async (id: string, payload: any): Promise<NotificationTemplateItem> => {
    const { data } = await apiClient.put(`/notification-templates/${id}`, payload);
    return data;
  },

  deleteTemplate: async (id: string): Promise<{ success: boolean; message: string }> => {
    const { data } = await apiClient.delete(`/notification-templates/${id}`);
    return data;
  },
};
