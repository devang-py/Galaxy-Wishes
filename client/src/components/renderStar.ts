import type { Stroke } from '../types';

/**
 * Shared neon glow stroke renderer used on the drawing canvas, galaxy canvas,
 * wish popup, and thumbnails so every star looks consistent everywhere.
 */
export function renderStarStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: Stroke[],
  fallbackColor: string,
  options?: {
    lineWidth?: number;
    glowBlur?: number;
    scale?: number;
    offsetX?: number;
    offsetY?: number;
  }
): void {
  if (!Array.isArray(strokes) || strokes.length === 0) return;

  const lineWidth = options?.lineWidth ?? 3;
  const glowBlur = options?.glowBlur ?? 18;
  const scale = options?.scale ?? 1;
  const offsetX = options?.offsetX ?? 0;
  const offsetY = options?.offsetY ?? 0;

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const stroke of strokes) {
    if (!stroke || !Array.isArray(stroke.points) || stroke.points.length === 0) continue;
    const validPoints = stroke.points.filter(
      (pt) => pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)
    );
    if (validPoints.length === 0) continue;

    const color =
      typeof stroke.color === 'string' && stroke.color.trim()
        ? stroke.color
        : fallbackColor;

    const tracePath = () => {
      ctx.beginPath();
      ctx.moveTo(validPoints[0].x, validPoints[0].y);
      if (validPoints.length === 1) {
        ctx.lineTo(validPoints[0].x + 0.01, validPoints[0].y + 0.01);
      } else {
        for (let i = 1; i < validPoints.length; i++) {
          ctx.lineTo(validPoints[i].x, validPoints[i].y);
        }
      }
    };

    // Outer neon glow pass
    ctx.strokeStyle = color;
    ctx.lineWidth = lineWidth * 1.4;
    ctx.shadowColor = color;
    ctx.shadowBlur = glowBlur;
    tracePath();
    ctx.stroke();

    // Near-white core pass
    ctx.strokeStyle = '#f8fffc';
    ctx.lineWidth = Math.max(1, lineWidth * 0.55);
    ctx.shadowColor = color;
    ctx.shadowBlur = glowBlur * 0.4;
    tracePath();
    ctx.stroke();
  }

  ctx.restore();
}
