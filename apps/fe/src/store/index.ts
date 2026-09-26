import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/auth-slice';
import internalAuthReducer from './slices/internal-auth-slice';

export const store = configureStore({
  reducer: {
    tenantAuth: authReducer,
    internalAuth: internalAuthReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
