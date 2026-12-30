import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchMyStars } from '../store/slices/starsSlice';

export function useStars(isAuthenticated: boolean) {
  const dispatch = useAppDispatch();
  const starsState = useAppSelector((state) => state.stars);

  useEffect(() => {
    if (isAuthenticated) {
      void dispatch(fetchMyStars());
    }
  }, [dispatch, isAuthenticated]);

  return {
    stars: starsState.items,
    myStars: starsState.myStars,
    myStar: starsState.myStars[0] ?? null,
    myStarsLoading: starsState.myStarsLoading,
    myStarsError: starsState.myStarsError,
    isMyStarsOpen: starsState.isMyStarsOpen,
    selectedStar: starsState.selectedStar,
    trackedStarId: starsState.trackedStarId,
    loading: starsState.loading,
    creating: starsState.creating,
    deletingIds: starsState.deletingIds,
    deleteError: starsState.deleteError,
    error: starsState.error,
    createError: starsState.createError,
    createFieldErrors: starsState.createFieldErrors,
  };
}
