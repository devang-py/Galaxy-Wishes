import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MAX_STARS_PER_USER, NEON_COLORS, STAR_LIMIT_MESSAGE } from '../constants/colors';
import { useAuth } from '../hooks/useAuth';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  clearDeleteError,
  deleteStar,
  fetchMyStars,
  setTrackedStarId,
} from '../store/slices/starsSlice';
import { StarThumbnail } from './StarThumbnail';

interface MyStarsPopupProps {
  onClose: () => void;
}

function getColorLabel(hex: string): string {
  const match = NEON_COLORS.find((c) => c.hex.toLowerCase() === hex.toLowerCase());
  return match ? match.name : hex;
}

export function MyStarsPopup({ onClose }: MyStarsPopupProps) {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const { myStars, myStarsLoading, myStarsError, deletingIds, deleteError } =
    useAppSelector((state) => state.stars);

  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  useEffect(() => {
    void dispatch(fetchMyStars());
    dispatch(clearDeleteError());
  }, [dispatch]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const starCount = myStarsLoading ? (user?.starCount ?? 0) : myStars.length;
  const atStarLimit = starCount >= MAX_STARS_PER_USER;

  const handleTrackStar = (starId: string) => {
    dispatch(setTrackedStarId(starId));
    onClose();
  };

  const handleConfirmDelete = async (starId: string) => {
    const result = await dispatch(deleteStar(starId));
    if (deleteStar.fulfilled.match(result)) {
      window.location.reload();
      return;
    }
    setConfirmingId(null);
  };

  return (
    <div
      className="popup-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="my-stars-popup-title"
    >
      <div className="popup-card my-stars-popup" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="popup-close"
          onClick={onClose}
          aria-label="Close My Stars"
        >
          ×
        </button>

        <div className="my-stars-popup__header">
          <h2 id="my-stars-popup-title">My Stars</h2>
          <p className="muted-text">
            {starCount}/{MAX_STARS_PER_USER} stars used. Click any star to follow it.
          </p>
          {atStarLimit && (
            <p className="muted-text limit-note" role="status">
              {STAR_LIMIT_MESSAGE}
            </p>
          )}
        </div>

        {deleteError && (
          <p className="error-text my-stars-popup__error" role="alert">
            {deleteError}
          </p>
        )}

        {myStarsLoading && <p className="muted-text my-stars-state">Loading your stars...</p>}

        {!myStarsLoading && myStarsError && (
          <div className="my-stars-state">
            <p className="error-text" role="alert">{myStarsError}</p>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => void dispatch(fetchMyStars())}
            >
              Try again
            </button>
          </div>
        )}

        {!myStarsLoading && !myStarsError && myStars.length === 0 && (
          <div className="my-stars-state">
            <p className="muted-text">No stars yet</p>
            <Link to="/create" className="btn btn--primary" onClick={onClose}>
              Add your star
            </Link>
          </div>
        )}

        {!myStarsLoading && !myStarsError && myStars.length > 0 && (
          <ul className="my-stars-list" aria-label="Your stars">
            {myStars.map((star) => {
              const isDeleting = deletingIds.includes(star.id);
              const isConfirming = confirmingId === star.id;

              return (
                <li key={star.id} className="my-star-row">
                  <button
                    type="button"
                    className="my-star-select"
                    onClick={() => handleTrackStar(star.id)}
                  >
                    <StarThumbnail star={star} />
                    <div className="my-star-meta">
                      <span className="my-star-wish">{star.wish}</span>
                      <div className="my-star-details">
                        <span className="my-star-color">
                          <span
                            className="my-star-color-dot"
                            style={{ backgroundColor: star.color }}
                            aria-hidden="true"
                          />
                          {getColorLabel(star.color)}
                        </span>
                        <span className="my-star-date">
                          {new Date(star.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="my-star-actions">
                    {isConfirming ? (
                      <>
                        <span className="confirm-text">Delete?</span>
                        <button
                          type="button"
                          className="btn btn--danger btn--sm"
                          disabled={isDeleting}
                          onClick={() => void handleConfirmDelete(star.id)}
                        >
                          {isDeleting ? 'Deleting...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          disabled={isDeleting}
                          onClick={() => setConfirmingId(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <>
                        <Link
                          to={`/stars/${star.id}/edit`}
                          className="btn btn--ghost btn--sm"
                          onClick={onClose}
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="btn btn--danger btn--sm"
                          disabled={isDeleting}
                          onClick={() => {
                            dispatch(clearDeleteError());
                            setConfirmingId(star.id);
                          }}
                        >
                          {isDeleting ? 'Deleting...' : 'Delete'}
                        </button>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
