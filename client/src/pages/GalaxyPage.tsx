import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { GalaxyCanvas } from '../components/GalaxyCanvas';
import { Navbar } from '../components/Navbar';
import { StarPopup } from '../components/StarPopup';
import { useAuth } from '../hooks/useAuth';
import { useStars } from '../hooks/useStars';
import { useAppDispatch } from '../store/hooks';
import { selectStar, setTrackedStarId, toggleTrackMyStar } from '../store/slices/starsSlice';

interface GalaxyLocationState {
  trackMyStar?: boolean;
  trackStarId?: string;
}

export function GalaxyPage() {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const { stars, myStar, selectedStar, trackedStarId, loading, error } = useStars(Boolean(user));
  const location = useLocation();
  const state = (location.state as GalaxyLocationState | null) ?? null;

  useEffect(() => {
    if (state?.trackStarId) {
      dispatch(setTrackedStarId(state.trackStarId));
      return;
    }
    if (state?.trackMyStar && myStar) {
      dispatch(setTrackedStarId(myStar.id));
    }
  }, [dispatch, state?.trackStarId, state?.trackMyStar, myStar]);

  return (
    <div className="galaxy-page">
      <Navbar
        onTrackMyStar={() => dispatch(toggleTrackMyStar())}
        isTracking={Boolean(myStar && trackedStarId === myStar.id)}
      />

      <GalaxyCanvas
        stars={stars}
        trackedStarId={trackedStarId}
        onSelectStar={(star) => dispatch(selectStar(star))}
      />

      {(loading || error || (!loading && stars.length === 0)) && (
        <div className="galaxy-status">
          {loading && <span className="muted-text">Loading sky...</span>}
          {!loading && error && <span className="error-text">{error}</span>}
          {!loading && !error && stars.length === 0 && (
            <span className="galaxy-empty">The sky is empty. Make the first wish.</span>
          )}
        </div>
      )}

      <div className="galaxy-credit">made by Devang</div>

      {selectedStar && (
        <StarPopup star={selectedStar} onClose={() => dispatch(selectStar(null))} />
      )}
    </div>
  );
}
