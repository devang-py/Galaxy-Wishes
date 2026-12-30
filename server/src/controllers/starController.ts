import type { NextFunction, Request, Response } from 'express';
import { starModel } from '../models/starModel.js';
import type { PublicStar, Stroke } from '../types/index.js';
import {
  createStarSchema,
  formatZodError,
  MAX_STARS_PER_USER,
  starIdSchema,
} from '../validators/schemas.js';

const STAR_LIMIT_MESSAGE = `You can add up to ${MAX_STARS_PER_USER} stars only.`;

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

  async listMine(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const stars = await starModel.findAllByUserId(req.userId);
      res.json({ stars: stars.map(toPublicStar) });
    } catch (err) {
      next(err);
    }
  },

  async getForEdit(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const parsedId = starIdSchema.safeParse(req.params.id);
      if (!parsedId.success) {
        res.status(404).json({ error: 'Star not found' });
        return;
      }

      const star = await starModel.findByIdAndUserId(parsedId.data, req.userId);
      if (!star) {
        res.status(404).json({ error: 'Star not found' });
        return;
      }

      res.json({ star: toPublicStar(star) });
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
      const result = await starModel.createWithLimit(
        req.userId,
        drawing,
        color,
        wish,
        MAX_STARS_PER_USER
      );

      if (result.status === 'user_not_found') {
        res.status(401).json({ error: 'User no longer exists' });
        return;
      }

      if (result.status === 'limit_reached') {
        res.status(403).json({ error: STAR_LIMIT_MESSAGE });
        return;
      }

      res.status(201).json({ star: toPublicStar(result.star) });
    } catch (err) {
      next(err);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const parsedId = starIdSchema.safeParse(req.params.id);
      if (!parsedId.success) {
        res.status(404).json({ error: 'Star not found' });
        return;
      }

      const parsed = createStarSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json(formatZodError(parsed.error));
        return;
      }

      const { drawing, color, wish } = parsed.data;
      const updated = await starModel.updateByIdAndUserId(
        parsedId.data,
        req.userId,
        drawing,
        color,
        wish
      );

      if (!updated) {
        res.status(404).json({ error: 'Star not found' });
        return;
      }

      res.json({ star: toPublicStar(updated) });
    } catch (err) {
      next(err);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const parsedId = starIdSchema.safeParse(req.params.id);
      if (!parsedId.success) {
        res.status(404).json({ error: 'Star not found' });
        return;
      }

      const deleted = await starModel.deleteByIdAndUserId(parsedId.data, req.userId);
      if (!deleted) {
        res.status(404).json({ error: 'Star not found' });
        return;
      }

      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },
};
