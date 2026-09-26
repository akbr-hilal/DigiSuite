import { useAppDispatch, useAppSelector } from './hooks';
import {
  setAuthSession as setReduxSession,
  setUser as setReduxUser,
  subscribeModule as subscribeReduxModule,
  unsubscribeModule as unsubscribeReduxModule,
  logout as logoutRedux,
  UserSession,
} from './slices/auth-slice';

export type { UserSession };

export function useAuthStore() {
  const dispatch = useAppDispatch();
  const { user, accessToken, refreshToken } = useAppSelector((state) => state.tenantAuth);

  return {
    user,
    accessToken,
    refreshToken,
    setUser: (u: UserSession) => dispatch(setReduxUser(u)),
    setAuthSession: (u: UserSession, token: string, refresh?: string) =>
      dispatch(setReduxSession({ user: u, accessToken: token, refreshToken: refresh })),
    subscribeModule: (moduleCode: string) => dispatch(subscribeReduxModule(moduleCode)),
    unsubscribeModule: (moduleCode: string) => dispatch(unsubscribeReduxModule(moduleCode)),
    logout: () => dispatch(logoutRedux()),
  };
}
