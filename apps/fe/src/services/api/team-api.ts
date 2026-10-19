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

export interface TeamMembersResponse {
  members: TeamMemberItem[];
  totalCount: number;
  maxUsers: number;
}

export const teamApi = {
  getTeamMembers: async (): Promise<TeamMembersResponse> => {
    const { data } = await apiClient.get('/team');
    if (Array.isArray(data)) {
      return { members: data, totalCount: data.length, maxUsers: 3 };
    }
    return {
      members: Array.isArray(data.members) ? data.members : [],
      totalCount: Number(data.totalCount) || (Array.isArray(data.members) ? data.members.length : 0),
      maxUsers: Number(data.maxUsers) || 3,
    };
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
