import { apiClient } from './axios-client';

export interface TeamMemberItem {
  id: string;
  name: string;
  email: string;
  phoneNumber?: string;
  role: 'OWNER' | 'ADMIN' | 'KASIR' | 'GUDANG' | 'FINANCE';
  primaryOutletId?: string;
  assignedOutletIds?: string[];
  assignedModules?: string[];
  mustChangePassword?: boolean;
  createdAt: string;
}

export interface CreateTeamMemberPayload {
  name: string;
  email: string;
  phoneNumber?: string;
  role: string;
  primaryOutletId?: string;
  assignedOutletIds?: string[];
  assignedModules?: string[];
}

export interface UpdateTeamMemberPayload {
  name?: string;
  phoneNumber?: string;
  role?: string;
  primaryOutletId?: string;
  assignedOutletIds?: string[];
  assignedModules?: string[];
}

export const teamApi = {
  getTeamMembers: async (): Promise<TeamMemberItem[]> => {
    const { data } = await apiClient.get('/team');
    return data;
  },

  addTeamMember: async (payload: CreateTeamMemberPayload): Promise<{
    success: boolean;
    message: string;
    user: TeamMemberItem;
  }> => {
    const { data } = await apiClient.post('/team', payload);
    return data;
  },

  updateTeamMember: async (
    id: string,
    payload: UpdateTeamMemberPayload
  ): Promise<{
    success: boolean;
    message: string;
    user: TeamMemberItem;
  }> => {
    const { data } = await apiClient.put(`/team/${id}`, payload);
    return data;
  },

  deleteTeamMember: async (id: string): Promise<{ success: boolean; message: string }> => {
    const { data } = await apiClient.delete(`/team/${id}`);
    return data;
  },
};
