import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { toApiErrorPayload, type ApiErrorPayload, type FieldErrors } from '../../services/api';
import { starService, type CreateStarPayload } from '../../services/starService';
import type { Star } from '../../types';
import { logoutUser, markHasStar } from './authSlice';

interface StarsState {
  items: Star[];
  myStars: Star[];
  myStarsLoading: boolean;
  myStarsError: string | null;
  selectedStar: Star | null;
  trackedStarId: string | null;
  loading: boolean;
  creating: boolean;
  error: string | null;
  createError: string | null;
  createFieldErrors: FieldErrors;
}

const initialState: StarsState = {
  items: [],
  myStars: [],
  myStarsLoading: false,
  myStarsError: null,
  selectedStar: null,
  trackedStarId: null,
  loading: false,
  creating: false,
  error: null,
  createError: null,
  createFieldErrors: {},
};

export const fetchStars = createAsyncThunk<
  Star[],
  void,
  { rejectValue: ApiErrorPayload }
>('stars/fetchAll', async (_, { rejectWithValue }) => {
  try {
    const { stars } = await starService.listAll();
    return stars;
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err, 'Unable to load stars'));
  }
});

export const fetchMyStars = createAsyncThunk<
  Star[],
  void,
  { rejectValue: ApiErrorPayload }
>('stars/fetchMine', async (_, { rejectWithValue }) => {
  try {
    const { stars } = await starService.listMine();
    return stars;
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err, 'Unable to load your stars'));
  }
});

export const createStar = createAsyncThunk<
  Star,
  CreateStarPayload,
  { rejectValue: ApiErrorPayload }
>('stars/create', async (payload, { dispatch, rejectWithValue }) => {
  try {
    const { star } = await starService.create(payload);
    dispatch(markHasStar());
    return star;
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err, 'Unable to save your star'));
  }
});

const starsSlice = createSlice({
  name: 'stars',
  initialState,
  reducers: {
    selectStar(state, action: PayloadAction<Star | null>) {
      state.selectedStar = action.payload;
    },
    setTrackedStarId(state, action: PayloadAction<string | null>) {
      state.trackedStarId = action.payload;
    },
    toggleTrackMyStar(state) {
      const latest = state.myStars[0];
      if (!latest) return;
      state.trackedStarId =
        state.trackedStarId === latest.id ? null : latest.id;
    },
    clearCreateErrors(state) {
      state.createError = null;
      state.createFieldErrors = {};
    },
  },
  extraReducers: (builder) => {
    builder
      // fetchStars
      .addCase(fetchStars.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStars.fulfilled, (state, action) => {
        state.items = action.payload;
        state.loading = false;
      })
      .addCase(fetchStars.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message ?? 'Unable to load stars';
      })
      // fetchMyStars
      .addCase(fetchMyStars.pending, (state) => {
        state.myStarsLoading = true;
        state.myStarsError = null;
      })
      .addCase(fetchMyStars.fulfilled, (state, action) => {
        state.myStars = action.payload;
        state.myStarsLoading = false;
      })
      .addCase(fetchMyStars.rejected, (state, action) => {
        state.myStarsLoading = false;
        state.myStarsError = action.payload?.message ?? 'Unable to load your stars';
      })
      // createStar
      .addCase(createStar.pending, (state) => {
        state.creating = true;
        state.createError = null;
        state.createFieldErrors = {};
      })
      .addCase(createStar.fulfilled, (state, action) => {
        state.creating = false;
        state.myStars.unshift(action.payload);
        state.items.unshift(action.payload);
        state.trackedStarId = action.payload.id;
      })
      .addCase(createStar.rejected, (state, action) => {
        state.creating = false;
        state.createError = action.payload?.message ?? 'Unable to save your star';
        state.createFieldErrors = action.payload?.fieldErrors ?? {};
      })
      // Clear user-specific star state on logout
      .addCase(logoutUser.fulfilled, (state) => {
        state.myStars = [];
        state.myStarsLoading = false;
        state.myStarsError = null;
        state.trackedStarId = null;
        state.createError = null;
        state.createFieldErrors = {};
      });
  },
});

export const { selectStar, setTrackedStarId, toggleTrackMyStar, clearCreateErrors } =
  starsSlice.actions;
export default starsSlice.reducer;
