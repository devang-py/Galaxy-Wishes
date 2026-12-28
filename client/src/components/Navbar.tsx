import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useAppSelector } from '../store/hooks';

interface NavbarProps {
  onTrackMyStar?: () => void;
  isTracking?: boolean;
}

export function Navbar({ onTrackMyStar, isTracking = false }: NavbarProps) {
  const { user, logout } = useAuth();
  const totalStars = useAppSelector((state) => state.stars.items.length);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleTrackClick = () => {
    if (location.pathname !== '/') {
      navigate('/', { state: { trackMyStar: true } });
      return;
    }
    onTrackMyStar?.();
  };

  const handleAddStarClick = () => {
    if (!user) {
      navigate('/login');
      return;
    }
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
        </p>
      </div>

      <nav className="navbar__actions" aria-label="Main navigation">
        <button
          type="button"
          className="nav-link"
          onClick={handleAddStarClick}
        >
          Add your star
        </button>
        {user ? (
          <>
            <Link to="/my-stars" className="nav-link">
              My Stars
            </Link>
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
