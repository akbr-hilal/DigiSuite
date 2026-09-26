import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface InternalUserSession {
  id: string;
  name: string;
  email: string;
  role: 'SUPERADMIN';
  tenantId: string;
  tenantName: string;
  activeModules: string[];
}

export interface InternalAuthState {
  internalUser: InternalUserSession | null;
  internalAccessToken: string | null;
  internalRefreshToken: string | null;
  isInternalAuthenticated: boolean;
}

const STORAGE_KEY = 'digisuite_internal_auth_store';

const getInitialState = (): InternalAuthState => {
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.internalUser && parsed.internalAccessToken) {
          return {
            internalUser: parsed.internalUser,
            internalAccessToken: parsed.internalAccessToken,
            internalRefreshToken: parsed.internalRefreshToken || null,
            isInternalAuthenticated: true,
          };
        }
      }
    } catch (e) {
      console.error('Failed to parse internal auth state from localStorage:', e);
    }
  }
  return {
    internalUser: null,
    internalAccessToken: null,
    internalRefreshToken: null,
    isInternalAuthenticated: false,
  };
};

const saveToLocalStorage = (state: InternalAuthState) => {
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Failed to save internal auth state to localStorage:', e);
    }
  }
};

export const internalAuthSlice = createSlice({
  name: 'internalAuth',
  initialState: getInitialState(),
  reducers: {
    setInternalAuthSession: (
      state,
      action: PayloadAction<{ user: InternalUserSession; accessToken: string; refreshToken?: string }>
    ) => {
      state.internalUser = action.payload.user;
      state.internalAccessToken = action.payload.accessToken;
      state.internalRefreshToken = action.payload.refreshToken || null;
      state.isInternalAuthenticated = true;
      saveToLocalStorage(state);
    },
    setInternalUser: (state, action: PayloadAction<InternalUserSession>) => {
      state.internalUser = action.payload;
      saveToLocalStorage(state);
    },
    logoutInternal: (state) => {
      state.internalUser = null;
      state.internalAccessToken = null;
      state.internalRefreshToken = null;
      state.isInternalAuthenticated = false;
      if (typeof window !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
    },
  },
});

export const { setInternalAuthSession, setInternalUser, logoutInternal } = internalAuthSlice.actions;
export default internalAuthSlice.reducer;
