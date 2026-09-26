import { useAppDispatch, useAppSelector } from './hooks';
import {
  setInternalAuthSession as setInternalReduxSession,
  setInternalUser as setInternalReduxUser,
  logoutInternal as logoutInternalRedux,
  InternalUserSession,
} from './slices/internal-auth-slice';

export type { InternalUserSession };

export function useInternalAuthStore() {
  const dispatch = useAppDispatch();
  const { internalUser, internalAccessToken, internalRefreshToken } = useAppSelector(
    (state) => state.internalAuth
  );

  return {
    internalUser,
    internalAccessToken,
    internalRefreshToken,
    setInternalUser: (u: InternalUserSession) => dispatch(setInternalReduxUser(u)),
    setInternalAuthSession: (u: InternalUserSession, token: string, refresh?: string) =>
      dispatch(setInternalReduxSession({ user: u, accessToken: token, refreshToken: refresh })),
    logoutInternal: () => dispatch(logoutInternalRedux()),
  };
}
