import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface Toast {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
}

interface UiState {
  sidebarOpen: boolean;
  toast: Toast | null;
}

const initialState: UiState = {
  sidebarOpen: false,
  toast: null
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setSidebarOpen(state, action: PayloadAction<boolean>) {
      state.sidebarOpen = action.payload;
    },
    showToast: {
      reducer(state, action: PayloadAction<Toast>) {
        state.toast = action.payload;
      },
      prepare(message: string, tone: Toast['tone'] = 'success') {
        return { payload: { id: crypto.randomUUID(), message, tone } };
      }
    },
    clearToast(state) {
      state.toast = null;
    }
  }
});

export const { setSidebarOpen, showToast, clearToast } = uiSlice.actions;
export default uiSlice.reducer;
