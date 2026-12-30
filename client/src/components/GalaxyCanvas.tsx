import { useEffect, useRef, type MouseEvent } from 'react';
import type { Star } from '../types';
import { DRAWING_CANVAS_SIZE } from './DrawingCanvas';
import { renderStarStrokes } from './renderStar';

interface GalaxyCanvasProps {
  stars: Star[];
  trackedStarId: string | null;
  onSelectStar: (star: Star) => void;
}

interface BgStar {
  x: number;
  y: number;
  size: number;
  depth: number;
  baseAlpha: number;
  twinkleSpeed: number;
  phase: number;
  color: string;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
}

interface Comet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  life: number;
  maxLife: number;
}

interface SimStar {
  id: string;
  star: Star;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  orbitAngle: number;
  orbitRadius: number;
  orbitSpeed: number;
}

interface PlacedStar {
  star: Star;
  x: number;
  y: number;
  radius: number;
}

interface CachedSprite {
  canvas: HTMLCanvasElement;
  logicalSize: number;
  signature: string;
}

// Off-center Milky Way band geometry (normalized screen coordinates)
const BAND_CX = 0.56;
const BAND_CY = 0.44;
const BAND_ANGLE = -0.46; // radians

const BG_STAR_COLORS = ['#d8dde8', '#cfd6e4', '#e8e6df', '#b8c4d8', '#dcd6cc'];

function gaussianRandom(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

function getWishPreview(wish: string, maxWords = 5): string {
  const words = wish.trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return words.join(' ');
  return `${words.slice(0, maxWords).join(' ')}…`;
}

function buildSkyBackdrop(width: number, height: number): HTMLCanvasElement {
  const off = document.createElement('canvas');
  off.width = Math.max(1, width);
  off.height = Math.max(1, height);
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  // Near-black navy sky
  ctx.fillStyle = '#07090f';
  ctx.fillRect(0, 0, width, height);

  // One faint, off-center, irregular band like the Milky Way
  ctx.save();
  ctx.translate(width * BAND_CX, height * BAND_CY);
  ctx.rotate(BAND_ANGLE);

  const span = Math.max(width, height) * 0.85;

  // Irregular mottled pockets along the band (deterministic look, very subtle)
  const pockets = [
    { x: -0.48, y: 0.03, rx: 0.24, ry: 0.09, a: 0.032, tint: '175, 190, 215' },
    { x: -0.32, y: -0.02, rx: 0.2, ry: 0.075, a: 0.042, tint: '190, 200, 220' },
    { x: -0.14, y: 0.025, rx: 0.26, ry: 0.105, a: 0.048, tint: '195, 205, 224' },
    { x: 0.02, y: -0.015, rx: 0.22, ry: 0.095, a: 0.052, tint: '205, 212, 228' },
    { x: 0.19, y: 0.02, rx: 0.28, ry: 0.11, a: 0.044, tint: '180, 194, 216' },
    { x: 0.36, y: -0.03, rx: 0.21, ry: 0.08, a: 0.034, tint: '170, 186, 210' },
    { x: 0.5, y: 0.015, rx: 0.18, ry: 0.07, a: 0.024, tint: '165, 180, 205' },
  ];

  for (const p of pockets) {
    ctx.save();
    ctx.translate(p.x * span, p.y * span);
    ctx.scale(1, p.ry / p.rx);
    const r = p.rx * span;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(${p.tint}, ${p.a})`);
    g.addColorStop(0.52, `rgba(${p.tint}, ${p.a * 0.4})`);
    g.addColorStop(1, 'rgba(7, 9, 15, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle dark dust lane carving irregularly through the center of the band
  const rifts = [
    { x: -0.18, y: 0.005, rx: 0.18, ry: 0.028 },
    { x: 0.08, y: -0.006, rx: 0.22, ry: 0.032 },
    { x: 0.28, y: 0.012, rx: 0.14, ry: 0.024 },
  ];
  for (const rift of rifts) {
    ctx.save();
    ctx.translate(rift.x * span, rift.y * span);
    ctx.scale(1, rift.ry / rift.rx);
    const r = rift.rx * span;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, 'rgba(7, 9, 15, 0.58)');
    g.addColorStop(1, 'rgba(7, 9, 15, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
  return off;
}

function createBgStars(width: number, height: number): BgStar[] {
  const count = Math.min(340, Math.max(190, Math.floor((width * height) / 4200)));
  const span = Math.max(width, height) * 0.95;
  const bandOriginX = width * BAND_CX;
  const bandOriginY = height * BAND_CY;
  const cos = Math.cos(BAND_ANGLE);
  const sin = Math.sin(BAND_ANGLE);

  return Array.from({ length: count }, () => {
    const inBand = Math.random() < 0.62;
    let x: number;
    let y: number;

    if (inBand) {
      // Cluster unevenly along the Milky Way band
      const along = (Math.random() - 0.5) * span + gaussianRandom() * span * 0.08;
      const across = gaussianRandom() * Math.min(width, height) * (0.075 + Math.random() * 0.06);
      x = bandOriginX + along * cos - across * sin;
      y = bandOriginY + along * sin + across * cos;
      // Wrap gently if outside viewport
      x = ((x % width) + width) % width;
      y = ((y % height) + height) % height;
    } else {
      x = Math.random() * width;
      y = Math.random() * height;
    }

    // Mostly tiny and dim; a few slightly brighter — always dimmer than users' stars
    const tier = Math.random();
    const size =
      tier > 0.96
        ? 1.45 + Math.random() * 0.5
        : tier > 0.78
          ? 0.9 + Math.random() * 0.4
          : 0.45 + Math.random() * 0.45;
    const baseAlpha =
      tier > 0.96
        ? 0.42 + Math.random() * 0.14
        : tier > 0.78
          ? 0.22 + Math.random() * 0.14
          : 0.1 + Math.random() * 0.14;

    return {
      x,
      y,
      size,
      depth: 0.2 + Math.random() * 0.55,
      baseAlpha,
      twinkleSpeed: 0.0006 + Math.random() * 0.0014,
      phase: Math.random() * Math.PI * 2,
      color: BG_STAR_COLORS[Math.floor(Math.random() * BG_STAR_COLORS.length)],
    };
  });
}

function createDustMotes(width: number, height: number): DustMote[] {
  const count = Math.min(55, Math.max(25, Math.floor((width * height) / 28000)));
  return Array.from({ length: count }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.09,
    vy: (Math.random() - 0.5) * 0.06,
    radius: 0.8 + Math.random() * 1.4,
    alpha: 0.06 + Math.random() * 0.1,
    phase: Math.random() * Math.PI * 2,
  }));
}

function spawnComet(width: number, height: number): Comet {
  const fromTop = Math.random() < 0.65;
  const startX = fromTop ? Math.random() * width * 0.7 : -40;
  const startY = fromTop ? -30 : Math.random() * height * 0.4;
  const angle = 0.4 + Math.random() * 0.32;
  const speed = 4.6 + Math.random() * 2.6;

  return {
    x: startX,
    y: startY,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    length: 95 + Math.random() * 90,
    life: 0,
    maxLife: 110 + Math.random() * 60,
  };
}

function getStarSignature(star: Star): string {
  return `${star.color}|${JSON.stringify(star.drawing)}`;
}

function createStarSprite(star: Star, signature: string): CachedSprite {
  const logicalSize = 128;
  const padding = 28;
  const scale = (logicalSize - padding * 2) / DRAWING_CANVAS_SIZE;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const canvas = document.createElement('canvas');
  canvas.width = logicalSize * dpr;
  canvas.height = logicalSize * dpr;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    try {
      ctx.scale(dpr, dpr);
      renderStarStrokes(ctx, star.drawing, star.color, {
        lineWidth: 16,
        glowBlur: 18,
        scale,
        offsetX: padding,
        offsetY: padding,
      });
    } catch (err) {
      console.error('[canvas] Failed to render star sprite:', star.id, err);
    }
  }

  return { canvas, logicalSize, signature };
}

export function GalaxyCanvas({ stars, trackedStarId, onSelectStar }: GalaxyCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const placedRef = useRef<PlacedStar[]>([]);
  const hoveredIdRef = useRef<string | null>(null);
  const spritesRef = useRef<Map<string, CachedSprite>>(new Map());
  const simStarsRef = useRef<SimStar[]>([]);
  const trackedIdRef = useRef<string | null>(trackedStarId);

  useEffect(() => {
    const cache = spritesRef.current;
    const validIds = new Set(stars.map((s) => s.id));
    for (const id of cache.keys()) {
      if (!validIds.has(id)) cache.delete(id);
    }
    for (const star of stars) {
      const signature = getStarSignature(star);
      const cached = cache.get(star.id);
      if (!cached || cached.signature !== signature) {
        cache.set(star.id, createStarSprite(star, signature));
      }
    }

    const existing = new Map(simStarsRef.current.map((s) => [s.id, s]));
    simStarsRef.current = stars.map((star, index) => {
      const prev = existing.get(star.id);
      if (prev) {
        return { ...prev, star };
      }
      const count = Math.max(stars.length, 1);
      const goldenAngle = index * 2.3999632;
      const ring = Math.min(280, 80 + Math.sqrt(index + 1) * 64);
      const angle = count <= 2 ? index * Math.PI + 0.35 : goldenAngle;
      return {
        id: star.id,
        star,
        x: Math.cos(angle) * ring,
        y: Math.sin(angle) * ring * 0.66,
        vx: 0,
        vy: 0,
        radius: 42,
        phase: Math.random() * Math.PI * 2,
        orbitAngle: angle,
        orbitRadius: ring,
        orbitSpeed: (0.00018 + (index % 5) * 0.00004) * (index % 2 === 0 ? 1 : -0.8),
      };
    });
  }, [stars]);

  useEffect(() => {
    trackedIdRef.current = trackedStarId;
  }, [trackedStarId]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frameId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let sky = buildSkyBackdrop(width, height);
    let bgStars = createBgStars(width, height);
    let dust = createDustMotes(width, height);
    let comets: Comet[] = [];
    let nextCometAt = performance.now() + 3200;

    let camX = 0;
    let camY = 0;
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      sky = buildSkyBackdrop(width, height);
      bgStars = createBgStars(width, height);
      dust = createDustMotes(width, height);
    };

    const handleWindowMouseMove = (e: globalThis.MouseEvent) => {
      mouse.tx = (e.clientX - width / 2) / Math.max(width, 1);
      mouse.ty = (e.clientY - height / 2) / Math.max(height, 1);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleWindowMouseMove);

    let lastTime = performance.now();

    const draw = (time: number) => {
      const dt = Math.min(48, time - lastTime);
      lastTime = time;
      const cx = width / 2;
      const cy = height / 2;

      mouse.x += (mouse.tx - mouse.x) * 0.035;
      mouse.y += (mouse.ty - mouse.y) * 0.035;

      // 1. Near-black navy sky + faint off-center Milky Way band
      ctx.drawImage(sky, 0, 0, width, height);

      // 2. Dim background stars clustered unevenly along the band
      for (const s of bgStars) {
        const px = (s.x - mouse.x * 16 * s.depth + width) % width;
        const py = (s.y - mouse.y * 16 * s.depth + height) % height;
        const twinkle = 0.72 + 0.28 * Math.sin(time * s.twinkleSpeed + s.phase);

        ctx.globalAlpha = s.baseAlpha * twinkle;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(px, py, s.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 3. Very subtle drifting celestial dust
      for (const mote of dust) {
        mote.x += mote.vx * (dt * 0.06);
        mote.y += mote.vy * (dt * 0.06);
        if (mote.x < -8) mote.x = width + 8;
        if (mote.x > width + 8) mote.x = -8;
        if (mote.y < -8) mote.y = height + 8;
        if (mote.y > height + 8) mote.y = -8;

        const alpha = mote.alpha * (0.6 + 0.4 * Math.sin(time * 0.0008 + mote.phase));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#c8d0df';
        ctx.beginPath();
        ctx.arc(mote.x - mouse.x * 10, mote.y - mouse.y * 10, mote.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 4. Occasional subtle comet passing in the distance
      if (time >= nextCometAt && comets.length < 1) {
        comets.push(spawnComet(width, height));
        nextCometAt = time + 5500 + Math.random() * 6500;
      }

      comets = comets.filter((comet) => {
        comet.life += dt * 0.06;
        comet.x += comet.vx * (dt * 0.06);
        comet.y += comet.vy * (dt * 0.06);

        const progress = comet.life / comet.maxLife;
        if (progress >= 1 || comet.x > width + 180 || comet.y > height + 180) {
          return false;
        }

        const fade = Math.sin(progress * Math.PI);
        const mag = Math.hypot(comet.vx, comet.vy) || 1;
        const tailX = comet.x - (comet.vx / mag) * comet.length;
        const tailY = comet.y - (comet.vy / mag) * comet.length;

        const grad = ctx.createLinearGradient(comet.x, comet.y, tailX, tailY);
        grad.addColorStop(0, 'rgba(220, 228, 240, 0.55)');
        grad.addColorStop(1, 'rgba(220, 228, 240, 0)');

        ctx.save();
        ctx.globalAlpha = fade * 0.6;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(comet.x, comet.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        ctx.fillStyle = '#e8e6df';
        ctx.beginPath();
        ctx.arc(comet.x, comet.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        return true;
      });

      // 5. Gentle drift + soft collision separation (slows hovered star down)
      const nodes = simStarsRef.current;
      const step = dt * 0.06;
      const minDim = Math.min(width, height);
      const isCompact = width < 540;
      const orbitScale = Math.min(1, Math.max(0.46, (minDim - 70) / 520));
      const baseStarScale = isCompact ? 0.8 : 1;
      const minPairDist = isCompact ? 68 : 110;

      for (const n of nodes) {
        const isHovered = n.id === hoveredIdRef.current;
        const speedFactor = isHovered ? 0.14 : 1;
        n.orbitAngle += n.orbitSpeed * dt * speedFactor;

        const r = n.orbitRadius * orbitScale;
        const targetX = Math.cos(n.orbitAngle) * r;
        const targetY = Math.sin(n.orbitAngle) * r * (width < height ? 0.92 : 0.66);

        n.vx += (targetX - n.x) * 0.0014 * step * speedFactor;
        n.vy += (targetY - n.y) * 0.0014 * step * speedFactor;
      }

      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i];
          const b = nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy) || 0.001;
          if (dist < minPairDist) {
            const push = (minPairDist - dist) * 0.015;
            const nx = dx / dist;
            const ny = dy / dist;
            a.vx -= nx * push * (a.id === hoveredIdRef.current ? 0.2 : 1);
            a.vy -= ny * push * (a.id === hoveredIdRef.current ? 0.2 : 1);
            b.vx += nx * push * (b.id === hoveredIdRef.current ? 0.2 : 1);
            b.vy += ny * push * (b.id === hoveredIdRef.current ? 0.2 : 1);
          }
        }
      }

      for (const n of nodes) {
        const damping = n.id === hoveredIdRef.current ? 0.8 : 0.94;
        n.vx *= damping;
        n.vy *= damping;
        n.x += n.vx * step;
        n.y += n.vy * step;
      }

      // Smooth camera tracking
      const trackedNode = nodes.find((n) => n.id === trackedIdRef.current);
      const targetCamX = trackedNode ? -trackedNode.x : 0;
      const targetCamY = trackedNode ? -trackedNode.y : 0;
      camX += (targetCamX - camX) * 0.07;
      camY += (targetCamY - camY) * 0.07;

      // 6. Render users' glowing neon stars + hover wish preview
      const placed: PlacedStar[] = [];
      let hoveredPreview: { star: Star; x: number; y: number; radius: number } | null = null;

      for (const n of nodes) {
        const sx = cx + n.x + camX;
        const sy = cy + n.y + camY;
        const isTracked = n.id === trackedIdRef.current;
        const isHovered = n.id === hoveredIdRef.current;
        const pulse = 1 + Math.sin(time * 0.002 + n.phase) * 0.07;
        const sizeScale = (isTracked ? 1.16 : isHovered ? 1.12 : 0.98) * pulse * baseStarScale;
        const hitRadius = Math.max(44, n.radius * sizeScale);

        placed.push({ star: n.star, x: sx, y: sy, radius: hitRadius });
        if (isHovered) {
          hoveredPreview = { star: n.star, x: sx, y: sy, radius: hitRadius };
        }

        if (isTracked) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(sx, sy, 48 * sizeScale, 0, Math.PI * 2);
          ctx.strokeStyle = 'rgba(57, 255, 20, 0.72)';
          ctx.lineWidth = 1.25;
          ctx.setLineDash([5, 5]);
          ctx.lineDashOffset = -time * 0.02;
          ctx.stroke();
          ctx.restore();
        }

        const sprite = spritesRef.current.get(n.id);
        if (sprite) {
          const drawSize = sprite.logicalSize * sizeScale;
          ctx.drawImage(
            sprite.canvas,
            sx - drawSize / 2,
            sy - drawSize / 2,
            drawSize,
            drawSize
          );
          if (isTracked || isHovered) {
            ctx.save();
            ctx.globalAlpha = 0.3;
            ctx.globalCompositeOperation = 'lighter';
            ctx.drawImage(
              sprite.canvas,
              sx - drawSize / 2,
              sy - drawSize / 2,
              drawSize,
              drawSize
            );
            ctx.restore();
          }
        }
      }

      // Draw hover wish preview in Caveat font beside the hovered star
      if (hoveredPreview) {
        const label = getWishPreview(hoveredPreview.star.wish, 5);
        if (label) {
          ctx.save();
          ctx.font = '500 22px Caveat, cursive';
          ctx.textBaseline = 'middle';
          const textWidth = ctx.measureText(label).width;
          const gap = hoveredPreview.radius + 14;
          const fitsRight = hoveredPreview.x + gap + textWidth + 24 < width;
          const tx = fitsRight
            ? hoveredPreview.x + gap
            : hoveredPreview.x - gap;
          ctx.textAlign = fitsRight ? 'left' : 'right';
          ctx.fillStyle = '#e8e6df';
          ctx.fillText(label, tx, hoveredPreview.y);
          ctx.restore();
        }
      }

      placedRef.current = placed;
      frameId = window.requestAnimationFrame(draw);
    };

    frameId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleWindowMouseMove);
    };
  }, []);

  const findStarAt = (clientX: number, clientY: number): PlacedStar | null => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const x = clientX - rect.left;
    const y = clientY - rect.top;

    for (let i = placedRef.current.length - 1; i >= 0; i--) {
      const item = placedRef.current[i];
      if (Math.hypot(x - item.x, y - item.y) <= item.radius) {
        return item;
      }
    }
    return null;
  };

  const handleMouseMove = (e: MouseEvent<HTMLCanvasElement>) => {
    const hit = findStarAt(e.clientX, e.clientY);
    hoveredIdRef.current = hit ? hit.star.id : null;
    if (canvasRef.current) {
      canvasRef.current.style.cursor = hit ? 'pointer' : 'default';
    }
  };

  const handleClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const hit = findStarAt(e.clientX, e.clientY);
    if (hit) {
      hoveredIdRef.current = null;
      onSelectStar(hit.star);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      className="galaxy-canvas"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        hoveredIdRef.current = null;
      }}
      onClick={handleClick}
      aria-label="Shared wish galaxy"
    />
  );
}
