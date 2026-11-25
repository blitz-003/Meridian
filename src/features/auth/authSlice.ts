import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { UserDTO } from '@/src/lib/types';

interface AuthState {
  user: UserDTO | null;
  loading: boolean;
  error: string | null;
  lockedUntil: string | null;
}

const initialState: AuthState = {
  user: null,
  loading: false,
  error: null,
  lockedUntil: null
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<UserDTO | null>) {
      state.user = action.payload;
    },
    setLoading(state, action: PayloadAction<boolean>) {
      state.loading = action.payload;
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },
    setLockedUntil(state, action: PayloadAction<string | null>) {
      state.lockedUntil = action.payload;
    }
  }
});

export const { setUser, setLoading, setError, setLockedUntil } = authSlice.actions;
export default authSlice.reducer;
