import type { NeonColorOption } from '../types';

export const NEON_COLORS: NeonColorOption[] = [
  { name: 'Cyan', hex: '#00f0ff' },
  { name: 'Magenta', hex: '#ff2bd6' },
  { name: 'Green', hex: '#39ff14' },
  { name: 'Yellow', hex: '#ffe600' },
  { name: 'Purple', hex: '#b44cff' },
];

export const DEFAULT_STAR_COLOR = NEON_COLORS[0].hex;
export const MAX_WISH_LENGTH = 280;
export const MAX_STARS_PER_USER = 4;
export const STAR_LIMIT_MESSAGE = `You can add up to ${MAX_STARS_PER_USER} stars only.`;
