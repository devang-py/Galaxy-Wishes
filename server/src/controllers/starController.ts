import type { NextFunction, Request, Response } from 'express';
import { starModel } from '../models/starModel.js';
import type { PublicStar, Stroke } from '../types/index.js';
import { createStarSchema, formatZodError } from '../validators/schemas.js';

const toPublicStar = (star: {
  id: string;
  drawing: Stroke[];
  color: string;
  wish: string;
  created_at: Date;
}): PublicStar => ({
  id: star.id,
  drawing: star.drawing,
  color: star.color,
  wish: star.wish,
  createdAt: star.created_at.toISOString(),
});

export const starController = {
  async listPublic(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const stars = await starModel.findAllPublic();
      res.json({ stars: stars.map(toPublicStar) });
    } catch (err) {
      next(err);
    }
  },

  async getMine(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const star = await starModel.findByUserId(req.userId);
      res.json({ star: star ? toPublicStar(star) : null });
    } catch (err) {
      next(err);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const parsed = createStarSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json(formatZodError(parsed.error));
        return;
      }

      const { drawing, color, wish } = parsed.data;

      const created = await starModel.create(req.userId, drawing, color, wish);
      res.status(201).json({ star: toPublicStar(created) });
    } catch (err) {
      next(err);
    }
  },
};
