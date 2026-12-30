import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DrawingCanvas } from '../components/DrawingCanvas';
import { Navbar } from '../components/Navbar';
import {
  DEFAULT_STAR_COLOR,
  MAX_STARS_PER_USER,
  MAX_WISH_LENGTH,
  NEON_COLORS,
  STAR_LIMIT_MESSAGE,
} from '../constants/colors';
import { useAuth } from '../hooks/useAuth';
import type { FieldErrors } from '../services/api';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { clearCreateErrors, createStar } from '../store/slices/starsSlice';
import type { Stroke } from '../types';
import { validateCreateStarInput } from '../utils/validation';

export function CreateStarPage() {
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const { creating, createError, createFieldErrors: serverFieldErrors } = useAppSelector(
    (state) => state.stars
  );
  const navigate = useNavigate();

  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [color, setColor] = useState(DEFAULT_STAR_COLOR);
  const [wish, setWish] = useState('');
  const [clientFieldErrors, setClientFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    dispatch(clearCreateErrors());
  }, [dispatch]);

  const starCount = user?.starCount ?? 0;
  const atStarLimit = starCount >= MAX_STARS_PER_USER;

  if (atStarLimit) {
    return (
      <div className="page-shell">
        <Navbar />
        <main className="page-center">
          <section className="panel limit-panel">
            <h1>Star limit reached</h1>
            <p className="muted-text">
              {starCount}/{MAX_STARS_PER_USER} stars used
            </p>
            <p className="error-text" role="alert">{STAR_LIMIT_MESSAGE}</p>
            <div className="limit-actions">
              <Link
                to="/"
                state={{ openMyStars: true }}
                className="btn btn--primary btn--full"
              >
                View My Stars
              </Link>
              <Link to="/" className="btn btn--ghost btn--full">
                Back to galaxy
              </Link>
            </div>
          </section>
        </main>
      </div>
    );
  }

  const fieldErrors = { ...serverFieldErrors, ...clientFieldErrors };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    dispatch(clearCreateErrors());

    const validation = validateCreateStarInput({
      drawing: strokes,
      color,
      wish,
    });

    if (!validation.ok) {
      setClientFieldErrors(validation.fieldErrors);
      return;
    }

    setClientFieldErrors({});
    const result = await dispatch(createStar(validation.data));
    if (createStar.fulfilled.match(result)) {
      navigate('/', { state: { trackMyStar: true } });
    }
  };

  return (
    <div className="page-shell">
      <Navbar />
      <main className="page-center">
        <form className="panel create-star-form" onSubmit={handleSubmit} noValidate>
          <h1>Create your star</h1>
          <p className="muted-text">
            Draw a glowing star and attach your wish ({starCount}/{MAX_STARS_PER_USER} stars used).
          </p>

          <div className="color-picker" role="group" aria-label="Neon color palette">
            {NEON_COLORS.map((option) => (
              <button
                key={option.hex}
                type="button"
                className={`color-swatch ${color === option.hex ? 'color-swatch--active' : ''}`}
                style={{
                  backgroundColor: option.hex,
                }}
                onClick={() => {
                  setColor(option.hex);
                  if (clientFieldErrors.color) {
                    setClientFieldErrors((prev) => ({ ...prev, color: '' }));
                  }
                }}
                aria-label={option.name}
                title={option.name}
              />
            ))}
          </div>
          {fieldErrors.color && <span className="field-error text-center">{fieldErrors.color}</span>}

          <DrawingCanvas
            strokes={strokes}
            activeColor={color}
            onChange={(nextStrokes) => {
              setStrokes(nextStrokes);
              if (clientFieldErrors.drawing) {
                setClientFieldErrors((prev) => ({ ...prev, drawing: '' }));
              }
            }}
          />
          {fieldErrors.drawing && (
            <span className="field-error text-center">{fieldErrors.drawing}</span>
          )}

          <div className="canvas-actions">
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => setStrokes([])}
              disabled={strokes.length === 0}
            >
              Clear
            </button>
          </div>

          <label className="field">
            <span>Your wish ({wish.length}/{MAX_WISH_LENGTH})</span>
            <textarea
              value={wish}
              onChange={(e) => {
                setWish(e.target.value.slice(0, MAX_WISH_LENGTH));
                if (clientFieldErrors.wish) {
                  setClientFieldErrors((prev) => ({ ...prev, wish: '' }));
                }
              }}
              placeholder="Write a wish for the galaxy..."
              maxLength={MAX_WISH_LENGTH}
              rows={3}
              aria-invalid={Boolean(fieldErrors.wish)}
            />
            {fieldErrors.wish && <span className="field-error">{fieldErrors.wish}</span>}
          </label>

          {createError && !Object.keys(serverFieldErrors).length && (
            <p className="error-text" role="alert">{createError}</p>
          )}

          <button type="submit" className="btn btn--primary btn--full" disabled={creating}>
            {creating ? 'Saving star...' : 'Launch star into galaxy'}
          </button>
        </form>
      </main>
    </div>
  );
}
