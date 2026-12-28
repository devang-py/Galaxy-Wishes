import { useEffect, useRef } from 'react';
import type { Star } from '../types';
import { DRAWING_CANVAS_SIZE } from './DrawingCanvas';
import { renderStarStrokes } from './renderStar';

const THUMB_SIZE = 64;

interface StarThumbnailProps {
  star: Star;
}

export function StarThumbnail({ star }: StarThumbnailProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = THUMB_SIZE * dpr;
    canvas.height = THUMB_SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, THUMB_SIZE, THUMB_SIZE);

    const pad = 8;
    const scale = (THUMB_SIZE - pad * 2) / DRAWING_CANVAS_SIZE;
    renderStarStrokes(ctx, star.drawing, star.color, {
      lineWidth: 14,
      glowBlur: 12,
      scale,
      offsetX: pad,
      offsetY: pad,
    });
  }, [star]);

  return (
    <canvas
      ref={canvasRef}
      width={THUMB_SIZE}
      height={THUMB_SIZE}
      className="my-star-thumb"
      aria-hidden="true"
    />
  );
}
