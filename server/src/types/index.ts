export interface StrokePoint {
  x: number;
  y: number;
}

export interface Stroke {
  points: StrokePoint[];
  color?: string;
}

export interface UserRecord {
  id: string;
  email: string;
  password_hash: string;
  created_at: Date;
}

export interface PublicUser {
  id: string;
  email: string;
  createdAt: string;
  hasStar: boolean;
  starCount: number;
}

export interface StarRecord {
  id: string;
  user_id: string;
  drawing: Stroke[];
  color: string;
  wish: string;
  created_at: Date;
}

export interface PublicStar {
  id: string;
  drawing: Stroke[];
  color: string;
  wish: string;
  createdAt: string;
}

export interface JwtPayload {
  userId: string;
}
