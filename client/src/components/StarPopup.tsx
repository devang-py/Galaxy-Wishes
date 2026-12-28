import { useEffect, useRef } from 'react';
import type { Star } from '../types';
import { DRAWING_CANVAS_SIZE } from './DrawingCanvas';
import { renderStarStrokes } from './renderStar';

interface StarPopupProps {
  star: Star;
  onClose: () => void;
}

const PREVIEW_SIZE = 180;

export function StarPopup({ star, onClose }: StarPopupProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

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
      </div>
    </div>
  );
}
