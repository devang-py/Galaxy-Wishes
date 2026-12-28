import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import starsReducer from './slices/starsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    stars: starsReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
