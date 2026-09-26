import { apiClient } from './axios-client';

export interface SupportTicketCategoryItem {
  id: string;
  code: string;
  name: string;
  description?: string;
  priority: 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';
  slaHours: number;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SupportTicketReplyItem {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: 'TENANT' | 'SUPERADMIN' | 'SUPPORT_AGENT';
  message: string;
  createdAt: string;
}

export interface SupportTicketItem {
  id: string;
  ticketNumber: string;
  tenantId: string;
  tenantName: string;
  createdById: string;
  createdByName: string;
  createdByEmail: string;
  categoryId?: string;
  categoryCode: string;
  categoryName: string;
  subject: string;
  description: string;
  priority: 'URGENT' | 'HIGH' | 'MEDIUM' | 'LOW';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  slaHours: number;
  slaDeadline: string;
  isSlaBreached: boolean;
  assignedToId?: string;
  assignedToName?: string;
  replies: SupportTicketReplyItem[];
  createdAt: string;
  updatedAt: string;
}

export const supportTicketApi = {
  // Master Categories
  getActiveCategories: async (): Promise<SupportTicketCategoryItem[]> => {
    const { data } = await apiClient.get('/support-tickets/categories');
    return data;
  },

  getAllCategories: async (): Promise<SupportTicketCategoryItem[]> => {
    const { data } = await apiClient.get('/support-tickets/categories/all');
    return data;
  },

  createCategory: async (payload: any): Promise<SupportTicketCategoryItem> => {
    const { data } = await apiClient.post('/support-tickets/categories', payload);
    return data;
  },

  updateCategory: async (id: string, payload: any): Promise<SupportTicketCategoryItem> => {
    const { data } = await apiClient.put(`/support-tickets/categories/${id}`, payload);
    return data;
  },

  deleteCategory: async (id: string): Promise<{ success: boolean; message: string }> => {
    const { data } = await apiClient.delete(`/support-tickets/categories/${id}`);
    return data;
  },

  // Submitted Tickets (Dynamic & Realtime)
  createTicket: async (payload: { categoryCode: string; subject: string; description: string; priority?: string }): Promise<SupportTicketItem> => {
    const { data } = await apiClient.post('/support-tickets', payload);
    return data;
  },

  getTenantTickets: async (): Promise<SupportTicketItem[]> => {
    const { data } = await apiClient.get('/support-tickets/my-tickets');
    return data;
  },

  getAllTickets: async (): Promise<SupportTicketItem[]> => {
    const { data } = await apiClient.get('/support-tickets/inbox');
    return data;
  },

  getTicketById: async (id: string): Promise<SupportTicketItem> => {
    const { data } = await apiClient.get(`/support-tickets/${id}`);
    return data;
  },

  addReply: async (ticketId: string, message: string): Promise<SupportTicketItem> => {
    const { data } = await apiClient.post(`/support-tickets/${ticketId}/replies`, { message });
    return data;
  },

  updateTicketStatus: async (ticketId: string, payload: { status?: string; assignedToId?: string; assignedToName?: string }): Promise<SupportTicketItem> => {
    const { data } = await apiClient.put(`/support-tickets/${ticketId}/status`, payload);
    return data;
  },
};
