import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchMyStar } from '../store/slices/starsSlice';

export function useStars(isAuthenticated: boolean) {
  const dispatch = useAppDispatch();
  const starsState = useAppSelector((state) => state.stars);

  useEffect(() => {
    if (isAuthenticated) {
      void dispatch(fetchMyStar());
    }
  }, [dispatch, isAuthenticated]);

  return {
    stars: starsState.items,
    myStar: starsState.myStar,
    selectedStar: starsState.selectedStar,
    trackedStarId: starsState.trackedStarId,
    loading: starsState.loading,
    creating: starsState.creating,
    error: starsState.error,
    createError: starsState.createError,
    createFieldErrors: starsState.createFieldErrors,
  };
}
