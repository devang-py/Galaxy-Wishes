import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { toApiErrorPayload, type ApiErrorPayload, type FieldErrors } from '../../services/api';
import { starService, type CreateStarPayload } from '../../services/starService';
import type { Star } from '../../types';
import { decrementStarCount, incrementStarCount, logoutUser, setStarCount } from './authSlice';

interface StarsState {
  items: Star[];
  myStars: Star[];
  myStarsLoading: boolean;
  myStarsError: string | null;
  isMyStarsOpen: boolean;
  selectedStar: Star | null;
  trackedStarId: string | null;
  loading: boolean;
  creating: boolean;
  updating: boolean;
  deletingIds: string[];
  deleteError: string | null;
  error: string | null;
  createError: string | null;
  createFieldErrors: FieldErrors;
  updateError: string | null;
  updateFieldErrors: FieldErrors;
}

const initialState: StarsState = {
  items: [],
  myStars: [],
  myStarsLoading: false,
  myStarsError: null,
  isMyStarsOpen: false,
  selectedStar: null,
  trackedStarId: null,
  loading: false,
  creating: false,
  updating: false,
  deletingIds: [],
  deleteError: null,
  error: null,
  createError: null,
  createFieldErrors: {},
  updateError: null,
  updateFieldErrors: {},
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
>('stars/fetchMine', async (_, { dispatch, rejectWithValue }) => {
  try {
    const { stars } = await starService.listMine();
    dispatch(setStarCount(stars.length));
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
    dispatch(incrementStarCount());
    return star;
  } catch (err) {
    const apiErr = toApiErrorPayload(err, 'Unable to save your star');
    if (apiErr.status === 403) {
      void dispatch(fetchMyStars());
    }
    return rejectWithValue(apiErr);
  }
});

export const updateStar = createAsyncThunk<
  Star,
  { id: string; payload: CreateStarPayload },
  { rejectValue: ApiErrorPayload }
>('stars/update', async ({ id, payload }, { rejectWithValue }) => {
  try {
    const { star } = await starService.update(id, payload);
    return star;
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err, 'Unable to save changes'));
  }
});

export const deleteStar = createAsyncThunk<
  string,
  string,
  { rejectValue: ApiErrorPayload }
>('stars/delete', async (starId, { dispatch, rejectWithValue }) => {
  try {
    await starService.deleteById(starId);
    dispatch(decrementStarCount());
    return starId;
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err, 'Unable to delete star'));
  }
});

const starsSlice = createSlice({
  name: 'stars',
  initialState,
  reducers: {
    selectStar(state, action: PayloadAction<Star | null>) {
      state.selectedStar = action.payload;
      state.deleteError = null;
    },
    setMyStarsOpen(state, action: PayloadAction<boolean>) {
      state.isMyStarsOpen = action.payload;
      if (action.payload) {
        state.selectedStar = null;
        state.deleteError = null;
      }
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
    clearUpdateErrors(state) {
      state.updateError = null;
      state.updateFieldErrors = {};
    },
    clearDeleteError(state) {
      state.deleteError = null;
    },
  },
  extraReducers: (builder) => {
    builder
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
      .addCase(updateStar.pending, (state) => {
        state.updating = true;
        state.updateError = null;
        state.updateFieldErrors = {};
      })
      .addCase(updateStar.fulfilled, (state, action) => {
        const updated = action.payload;
        state.updating = false;
        const itemIdx = state.items.findIndex((s) => s.id === updated.id);
        if (itemIdx !== -1) {
          state.items[itemIdx] = updated;
        } else {
          state.items.unshift(updated);
        }
        const mineIdx = state.myStars.findIndex((s) => s.id === updated.id);
        if (mineIdx !== -1) {
          state.myStars[mineIdx] = updated;
        }
        if (state.selectedStar?.id === updated.id) {
          state.selectedStar = updated;
        }
        state.trackedStarId = updated.id;
      })
      .addCase(updateStar.rejected, (state, action) => {
        state.updating = false;
        state.updateError = action.payload?.message ?? 'Unable to save changes';
        state.updateFieldErrors = action.payload?.fieldErrors ?? {};
      })
      .addCase(deleteStar.pending, (state, action) => {
        state.deleteError = null;
        if (!state.deletingIds.includes(action.meta.arg)) {
          state.deletingIds.push(action.meta.arg);
        }
      })
      .addCase(deleteStar.fulfilled, (state, action) => {
        const id = action.payload;
        state.deletingIds = state.deletingIds.filter((item) => item !== id);
        state.items = state.items.filter((s) => s.id !== id);
        state.myStars = state.myStars.filter((s) => s.id !== id);
        if (state.trackedStarId === id) {
          state.trackedStarId = null;
        }
        if (state.selectedStar?.id === id) {
          state.selectedStar = null;
        }
      })
      .addCase(deleteStar.rejected, (state, action) => {
        state.deletingIds = state.deletingIds.filter((item) => item !== action.meta.arg);
        state.deleteError = action.payload?.message ?? 'Unable to delete star';
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.myStars = [];
        state.myStarsLoading = false;
        state.myStarsError = null;
        state.isMyStarsOpen = false;
        state.trackedStarId = null;
        state.deletingIds = [];
        state.deleteError = null;
        state.createError = null;
        state.createFieldErrors = {};
        state.updateError = null;
        state.updateFieldErrors = {};
      });
  },
});

export const {
  selectStar,
  setMyStarsOpen,
  setTrackedStarId,
  toggleTrackMyStar,
  clearCreateErrors,
  clearUpdateErrors,
  clearDeleteError,
} = starsSlice.actions;
export default starsSlice.reducer;
