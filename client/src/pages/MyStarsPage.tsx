import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { StarThumbnail } from '../components/StarThumbnail';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { fetchMyStars, setTrackedStarId } from '../store/slices/starsSlice';

function previewWish(wish: string, maxChars = 72): string {
  const trimmed = wish.trim();
  if (trimmed.length <= maxChars) return trimmed;
  return `${trimmed.slice(0, maxChars).trimEnd()}…`;
}

export function MyStarsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { myStars, myStarsLoading, myStarsError } = useAppSelector((state) => state.stars);

  useEffect(() => {
    void dispatch(fetchMyStars());
  }, [dispatch]);

  const handleSelectStar = (starId: string) => {
    dispatch(setTrackedStarId(starId));
    navigate('/', { state: { trackStarId: starId } });
  };

  return (
    <div className="page-shell">
      <Navbar />
      <main className="page-center">
        <section className="panel my-stars-panel">
          <h1>My Stars</h1>
          <p className="muted-text">Click any star to return to the galaxy and follow it.</p>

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
              <Link to="/create" className="btn btn--primary">
                Add your star
              </Link>
            </div>
          )}

          {!myStarsLoading && !myStarsError && myStars.length > 0 && (
            <ul className="my-stars-list" aria-label="Your stars">
              {myStars.map((star) => (
                <li key={star.id} className="my-star-row">
                  <button
                    type="button"
                    className="my-star-select"
                    onClick={() => handleSelectStar(star.id)}
                  >
                    <StarThumbnail star={star} />
                    <div className="my-star-meta">
                      <span className="my-star-wish">{previewWish(star.wish)}</span>
                      <span className="my-star-date">
                        {new Date(star.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </button>
                  <div className="my-star-actions">
                    <Link to={`/stars/${star.id}/edit`} className="btn btn--ghost btn--sm">
                      Edit
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
