import { useEffect, useRef, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { clearDeleteError, deleteStar } from '../store/slices/starsSlice';
import type { Star } from '../types';
import { DRAWING_CANVAS_SIZE } from './DrawingCanvas';
import { renderStarStrokes } from './renderStar';

interface StarPopupProps {
  star: Star;
  isOwner: boolean;
  onClose: () => void;
}

const PREVIEW_SIZE = 180;

export function StarPopup({ star, isOwner, onClose }: StarPopupProps) {
  const dispatch = useAppDispatch();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { deletingIds, deleteError } = useAppSelector((state) => state.stars);
  const [confirming, setConfirming] = useState(false);

  const isDeleting = deletingIds.includes(star.id);

  useEffect(() => {
    setConfirming(false);
    dispatch(clearDeleteError());
  }, [dispatch, star.id]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, PREVIEW_SIZE, PREVIEW_SIZE);
    renderStarStrokes(ctx, star.drawing, star.color, {
      lineWidth: 4,
      glowBlur: 20,
      scale: PREVIEW_SIZE / DRAWING_CANVAS_SIZE,
    });
  }, [star]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleConfirmDelete = async () => {
    const result = await dispatch(deleteStar(star.id));
    if (deleteStar.fulfilled.match(result)) {
      window.location.reload();
      return;
    }
    setConfirming(false);
  };

  return (
    <div className="popup-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="popup-card" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="popup-close" onClick={onClose} aria-label="Close wish">
          ×
        </button>

        <canvas
          ref={canvasRef}
          width={PREVIEW_SIZE}
          height={PREVIEW_SIZE}
          className="popup-star-canvas"
        />

        <p className="popup-wish">{star.wish}</p>
        <p className="muted-text popup-date">
          {new Date(star.createdAt).toLocaleDateString()}
        </p>

        {isOwner && (
          <div className="popup-owner-actions">
            {deleteError && (
              <p className="error-text text-center" role="alert">
                {deleteError}
              </p>
            )}
            {confirming ? (
              <div className="popup-confirm-row">
                <span className="confirm-text">Delete this star?</span>
                <button
                  type="button"
                  className="btn btn--danger btn--sm"
                  disabled={isDeleting}
                  onClick={() => void handleConfirmDelete()}
                >
                  {isDeleting ? 'Deleting...' : 'Confirm'}
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  disabled={isDeleting}
                  onClick={() => setConfirming(false)}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn btn--danger btn--sm"
                disabled={isDeleting}
                onClick={() => {
                  dispatch(clearDeleteError());
                  setConfirming(true);
                }}
              >
                {isDeleting ? 'Deleting...' : 'Delete'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
