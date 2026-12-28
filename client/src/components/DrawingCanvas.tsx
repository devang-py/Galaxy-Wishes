import { useCallback, useEffect, useRef, type PointerEvent } from 'react';
import type { Stroke, StrokePoint } from '../types';
import { CANVAS_SIZE, MAX_STROKES, MAX_POINTS_PER_STROKE } from '../utils/validation';
import { renderStarStrokes } from './renderStar';

export const DRAWING_CANVAS_SIZE = CANVAS_SIZE;

interface DrawingCanvasProps {
  strokes: Stroke[];
  activeColor: string;
  onChange: (strokes: Stroke[]) => void;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/**
 * Simple neon drawing canvas placeholder.
 * Clamps points inside [0, DRAWING_CANVAS_SIZE] so client and server validation stay aligned.
 */
export function DrawingCanvas({ strokes, activeColor, onChange }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const activeStrokeRef = useRef<Stroke | null>(null);

  const redraw = useCallback(
    (extraStroke?: Stroke | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.clearRect(0, 0, DRAWING_CANVAS_SIZE, DRAWING_CANVAS_SIZE);
      const list = extraStroke ? [...strokes, extraStroke] : strokes;
      renderStarStrokes(ctx, list, activeColor, { lineWidth: 4, glowBlur: 20 });
    },
    [strokes, activeColor]
  );

  useEffect(() => {
    redraw();
  }, [redraw]);

  const getPoint = (e: PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    const scaleX = DRAWING_CANVAS_SIZE / rect.width;
    const scaleY = DRAWING_CANVAS_SIZE / rect.height;
    return {
      x: Number(clamp((e.clientX - rect.left) * scaleX, 0, DRAWING_CANVAS_SIZE).toFixed(1)),
      y: Number(clamp((e.clientY - rect.top) * scaleY, 0, DRAWING_CANVAS_SIZE).toFixed(1)),
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (strokes.length >= MAX_STROKES) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    activeStrokeRef.current = { color: activeColor, points: [getPoint(e)] };
    redraw(activeStrokeRef.current);
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    if (activeStrokeRef.current.points.length >= MAX_POINTS_PER_STROKE) return;
    activeStrokeRef.current.points.push(getPoint(e));
    redraw(activeStrokeRef.current);
  };

  const finishStroke = () => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    isDrawingRef.current = false;
    const completed = activeStrokeRef.current;
    activeStrokeRef.current = null;
    onChange([...strokes, completed]);
  };

  return (
    <canvas
      ref={canvasRef}
      width={DRAWING_CANVAS_SIZE}
      height={DRAWING_CANVAS_SIZE}
      className="drawing-canvas"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
      aria-label="Star drawing canvas"
    />
  );
}
