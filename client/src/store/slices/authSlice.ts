import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { toApiErrorPayload, type ApiErrorPayload, type FieldErrors } from '../../services/api';
import { authService } from '../../services/authService';
import type { User } from '../../types';

interface Credentials {
  email: string;
  password: string;
}

interface AuthState {
  user: User | null;
  initialized: boolean;
  loading: boolean;
  submitting: boolean;
  error: string | null;
  fieldErrors: FieldErrors;
}

const initialState: AuthState = {
  user: null,
  initialized: false,
  loading: true,
  submitting: false,
  error: null,
  fieldErrors: {},
};

export const fetchMe = createAsyncThunk<User | null, void>(
  'auth/fetchMe',
  async () => {
    try {
      const { user } = await authService.me();
      return user;
    } catch {
      return null;
    }
  }
);

export const loginUser = createAsyncThunk<
  User,
  Credentials,
  { rejectValue: ApiErrorPayload }
>('auth/login', async ({ email, password }, { rejectWithValue }) => {
  try {
    const { user } = await authService.login(email, password);
    return user;
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err, 'Unable to log in'));
  }
});

export const signupUser = createAsyncThunk<
  User,
  Credentials,
  { rejectValue: ApiErrorPayload }
>('auth/signup', async ({ email, password }, { rejectWithValue }) => {
  try {
    const { user } = await authService.signup(email, password);
    return user;
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err, 'Unable to sign up'));
  }
});

export const logoutUser = createAsyncThunk<void, void>(
  'auth/logout',
  async () => {
    await authService.logout();
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setStarCount(state, action: PayloadAction<number>) {
      if (state.user) {
        state.user.starCount = action.payload;
        state.user.hasStar = action.payload > 0;
      }
    },
    incrementStarCount(state) {
      if (state.user) {
        state.user.starCount += 1;
        state.user.hasStar = true;
      }
    },
    decrementStarCount(state) {
      if (state.user) {
        state.user.starCount = Math.max(0, state.user.starCount - 1);
        state.user.hasStar = state.user.starCount > 0;
      }
    },
    clearAuthError(state) {
      state.error = null;
      state.fieldErrors = {};
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMe.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchMe.fulfilled, (state, action) => {
        state.user = action.payload;
        state.loading = false;
        state.initialized = true;
      })
      .addCase(fetchMe.rejected, (state) => {
        state.user = null;
        state.loading = false;
        state.initialized = true;
      })
      .addCase(loginUser.pending, (state) => {
        state.submitting = true;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.submitting = false;
        state.initialized = true;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload?.message ?? 'Unable to log in';
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(signupUser.pending, (state) => {
        state.submitting = true;
        state.error = null;
        state.fieldErrors = {};
      })
      .addCase(signupUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.submitting = false;
        state.initialized = true;
      })
      .addCase(signupUser.rejected, (state, action) => {
        state.submitting = false;
        state.error = action.payload?.message ?? 'Unable to sign up';
        state.fieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.error = null;
        state.fieldErrors = {};
      });
  },
});

export const { setStarCount, incrementStarCount, decrementStarCount, clearAuthError } =
  authSlice.actions;
export default authSlice.reducer;
