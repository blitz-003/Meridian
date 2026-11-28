import { configureStore } from '@reduxjs/toolkit';
import { api } from '@/src/features/api';
import authReducer from '@/src/features/auth/authSlice';
import uiReducer from '@/src/features/ui/uiSlice';
import '@/src/features/auth/api';
import '@/src/features/accounts/api';
import '@/src/features/transactions/api';
import '@/src/features/requests/api';
import '@/src/features/loans/api';
import '@/src/features/customers/api';
import '@/src/features/approvals/api';
import '@/src/features/analytics/api';
import '@/src/features/settings/api';
import '@/src/features/notifications/api';
import '@/src/features/stats/api';
import '@/src/features/two-factor/api';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    ui: uiReducer,
    [api.reducerPath]: api.reducer
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(api.middleware)
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
