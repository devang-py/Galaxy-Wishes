export interface StrokePoint {
  x: number;
  y: number;
}

export interface Stroke {
  points: StrokePoint[];
  color?: string;
}

export interface User {
  id: string;
  email: string;
  createdAt: string;
  hasStar: boolean;
  starCount: number;
}

export interface Star {
  id: string;
  drawing: Stroke[];
  color: string;
  wish: string;
  createdAt: string;
}

export interface NeonColorOption {
  name: string;
  hex: string;
}
