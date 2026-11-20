import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: 'OWNER' | 'ADMIN' | 'KASIR' | 'GUDANG' | 'FINANCE' | 'SUPERADMIN';
  tenantId: string;
  tenantName: string;
  primaryOutletId?: string;
  assignedOutletIds?: string[];
  activeModules: string[];
  isEmailVerified?: boolean;
  mustChangePassword?: boolean;
  subscriptionStatus?: 'TRIAL' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
  isSubscriptionExpired?: boolean;
  subscriptionEndDate?: string | null;
  subscriptionPlanName?: string;
}

export interface AuthState {
  user: UserSession | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
}

const STORAGE_KEY = 'digisuite_tenant_auth_store';

const getInitialState = (): AuthState => {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.user && parsed.accessToken) {
          return {
            user: parsed.user,
            accessToken: parsed.accessToken,
            refreshToken: parsed.refreshToken || null,
            isAuthenticated: true,
          };
        }
      }
    } catch (e) {
      console.error('Failed to parse tenant auth state from localStorage:', e);
    }
  }
  return {
    user: null,
    accessToken: null,
    refreshToken: null,
    isAuthenticated: false,
  };
};

const saveToLocalStorage = (state: AuthState) => {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save tenant auth state to localStorage:', e);
    }
  }
};

export const authSlice = createSlice({
  name: 'tenantAuth',
  initialState: getInitialState(),
  reducers: {
    setAuthSession: (
      state,
      action: PayloadAction<{ user: UserSession; accessToken: string; refreshToken?: string }>
    ) => {
      state.user = action.payload.user;
      state.accessToken = action.payload.accessToken;
      state.refreshToken = action.payload.refreshToken || null;
      state.isAuthenticated = true;
      saveToLocalStorage(state);
    },
    setUser: (state, action: PayloadAction<UserSession>) => {
      state.user = action.payload;
      saveToLocalStorage(state);
    },
    subscribeModule: (state, action: PayloadAction<string>) => {
      if (state.user && !state.user.activeModules.includes(action.payload)) {
        state.user.activeModules.push(action.payload);
        saveToLocalStorage(state);
      }
    },
    unsubscribeModule: (state, action: PayloadAction<string>) => {
      if (state.user) {
        state.user.activeModules = state.user.activeModules.filter((mod) => mod !== action.payload);
        saveToLocalStorage(state);
      }
    },
    logout: (state) => {
      state.user = null;
      state.accessToken = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
    },
  },
});

export const { setAuthSession, setUser, subscribeModule, unsubscribeModule, logout } = authSlice.actions;
export default authSlice.reducer;
