import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { GalaxyCanvas } from '../components/GalaxyCanvas';
import { MyStarsPopup } from '../components/MyStarsPopup';
import { Navbar } from '../components/Navbar';
import { StarPopup } from '../components/StarPopup';
import { useAuth } from '../hooks/useAuth';
import { useStars } from '../hooks/useStars';
import { useAppDispatch } from '../store/hooks';
import {
  fetchStars,
  selectStar,
  setMyStarsOpen,
  setTrackedStarId,
  toggleTrackMyStar,
} from '../store/slices/starsSlice';

interface GalaxyLocationState {
  trackMyStar?: boolean;
  trackStarId?: string;
  openMyStars?: boolean;
}

export function GalaxyPage() {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const {
    stars,
    myStars,
    myStar,
    isMyStarsOpen,
    selectedStar,
    trackedStarId,
    loading,
    error,
  } = useStars(Boolean(user));
  const location = useLocation();
  const state = (location.state as GalaxyLocationState | null) ?? null;

  useEffect(() => {
    if (state?.openMyStars && user) {
      dispatch(setMyStarsOpen(true));
    }
    if (state?.trackStarId) {
      dispatch(setTrackedStarId(state.trackStarId));
      return;
    }
    if (state?.trackMyStar && myStar) {
      dispatch(setTrackedStarId(myStar.id));
    }
  }, [dispatch, state?.openMyStars, state?.trackStarId, state?.trackMyStar, myStar, user]);

  const isSelectedStarOwner = Boolean(
    user && selectedStar && myStars.some((s) => s.id === selectedStar.id)
  );

  return (
    <div className="galaxy-page">
      <Navbar
        onTrackMyStar={() => dispatch(toggleTrackMyStar())}
        isTracking={Boolean(myStar && trackedStarId === myStar.id)}
      />

      <ErrorBoundary
        inline
        fallbackTitle="Sky couldn't render"
        fallbackMessage="Something interrupted the galaxy view. Your stars are safe."
      >
        <GalaxyCanvas
          stars={stars}
          trackedStarId={trackedStarId}
          onSelectStar={(star) => dispatch(selectStar(star))}
        />
      </ErrorBoundary>

      {(loading || error || (!loading && stars.length === 0)) && (
        <div className="galaxy-status">
          {loading && <span className="muted-text">Loading sky...</span>}
          {!loading && error && (
            <div className="galaxy-error-state">
              <span className="error-text" role="alert">{error}</span>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => void dispatch(fetchStars())}
              >
                Retry
              </button>
            </div>
          )}
          {!loading && !error && stars.length === 0 && (
            <span className="galaxy-empty">The sky is empty. Make the first wish.</span>
          )}
        </div>
      )}

      <div className="galaxy-credit">made by Devang</div>

      {isMyStarsOpen && user && (
        <MyStarsPopup onClose={() => dispatch(setMyStarsOpen(false))} />
      )}

      {selectedStar && (
        <StarPopup
          star={selectedStar}
          isOwner={isSelectedStarOwner}
          onClose={() => dispatch(selectStar(null))}
        />
      )}
    </div>
  );
}
