import { Link, useLocation, useNavigate } from 'react-router-dom';
import { MAX_STARS_PER_USER, STAR_LIMIT_MESSAGE } from '../constants/colors';
import { useAuth } from '../hooks/useAuth';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { setMyStarsOpen } from '../store/slices/starsSlice';

interface NavbarProps {
  onTrackMyStar?: () => void;
  isTracking?: boolean;
}

export function Navbar({ onTrackMyStar, isTracking = false }: NavbarProps) {
  const dispatch = useAppDispatch();
  const { user, logout } = useAuth();
  const totalStars = useAppSelector((state) => state.stars.items.length);
  const navigate = useNavigate();
  const location = useLocation();

  const starCount = user?.starCount ?? 0;
  const atStarLimit = Boolean(user && starCount >= MAX_STARS_PER_USER);

  const handleLogout = async () => {
    try {
      await logout();
    } catch (err) {
      console.error('[auth] Logout failed:', err);
    } finally {
      navigate('/');
    }
  };

  const handleTrackClick = () => {
    if (location.pathname !== '/') {
      navigate('/', { state: { trackMyStar: true } });
      return;
    }
    onTrackMyStar?.();
  };

  const handleMyStarsClick = () => {
    if (location.pathname !== '/') {
      navigate('/', { state: { openMyStars: true } });
      return;
    }
    dispatch(setMyStarsOpen(true));
  };

  const handleAddStarClick = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (atStarLimit) return;
    navigate('/create');
  };

  const countText =
    totalStars === 1
      ? '1 wish floating right now'
      : `${totalStars} wishes floating right now`;

  return (
    <header className="navbar">
      <div className="navbar__brand-group">
        <Link to="/" className="navbar__brand">
          <img src="/galaxy.jpg" alt="" className="navbar__logo" />
          <span>Galaxy of Wishes</span>
        </Link>
        <p className="navbar__subtitle" aria-live="polite">
          {countText}
          {user ? ` · ${starCount}/${MAX_STARS_PER_USER} stars used` : ''}
        </p>
      </div>

      <nav className="navbar__actions" aria-label="Main navigation">
        <button
          type="button"
          className="nav-link"
          onClick={handleAddStarClick}
          disabled={atStarLimit}
          title={atStarLimit ? STAR_LIMIT_MESSAGE : 'Add your star'}
          aria-label={atStarLimit ? `Add your star (${STAR_LIMIT_MESSAGE})` : 'Add your star'}
        >
          Add your star
        </button>
        {user ? (
          <>
            <button type="button" className="nav-link" onClick={handleMyStarsClick}>
              My Stars
            </button>
            {user.hasStar && (
              <button
                type="button"
                className={`nav-link ${isTracking ? 'nav-link--active' : ''}`}
                onClick={handleTrackClick}
              >
                {isTracking ? 'Tracking star' : 'Track my star'}
              </button>
            )}
            <button type="button" className="nav-link" onClick={handleLogout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="nav-link">
              Sign in
            </Link>
            <Link to="/signup" className="nav-link">
              Sign up
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
