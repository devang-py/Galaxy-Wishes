import bcrypt from 'bcrypt';
import type { CookieOptions, NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { starModel } from '../models/starModel.js';
import { userModel } from '../models/userModel.js';
import type { PublicUser } from '../types/index.js';
import { formatZodError, loginSchema, signupSchema } from '../validators/schemas.js';

const SALT_ROUNDS = 10;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const getCookieOptions = (): CookieOptions => ({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.isProduction ? 'lax' : 'lax',
  maxAge: SEVEN_DAYS_MS,
  path: '/',
});

const signToken = (userId: string): string =>
  jwt.sign({ userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

const toPublicUser = (
  user: { id: string; email: string; created_at: Date },
  starCount: number
): PublicUser => ({
  id: user.id,
  email: user.email,
  createdAt: user.created_at.toISOString(),
  hasStar: starCount > 0,
  starCount,
});

export const authController = {
  async signup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = signupSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json(formatZodError(parsed.error));
        return;
      }

      const { email, password } = parsed.data;

      const existing = await userModel.findByEmail(email);
      if (existing) {
        res.status(409).json({
          error: 'An account with this email already exists',
          fieldErrors: { email: 'An account with this email already exists' },
        });
        return;
      }

      const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
      const user = await userModel.create(email, passwordHash);

      const token = signToken(user.id);
      res.cookie(env.cookieName, token, getCookieOptions());
      res.status(201).json({ user: toPublicUser(user, 0) });
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json(formatZodError(parsed.error));
        return;
      }

      const { email, password } = parsed.data;

      const user = await userModel.findByEmail(email);
      if (!user) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      const isValid = await bcrypt.compare(password, user.password_hash);
      if (!isValid) {
        res.status(401).json({ error: 'Invalid email or password' });
        return;
      }

      const starCount = await starModel.countByUserId(user.id);
      const token = signToken(user.id);
      res.cookie(env.cookieName, token, getCookieOptions());
      res.json({ user: toPublicUser(user, starCount) });
    } catch (err) {
      next(err);
    }
  },

  logout(_req: Request, res: Response): void {
    res.clearCookie(env.cookieName, {
      httpOnly: true,
      secure: env.isProduction,
      sameSite: 'lax',
      path: '/',
    });
    res.json({ message: 'Logged out' });
  },

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.userId) {
        res.status(401).json({ error: 'Authentication required' });
        return;
      }

      const user = await userModel.findById(req.userId);
      if (!user) {
        res.status(401).json({ error: 'User no longer exists' });
        return;
      }

      const starCount = await starModel.countByUserId(user.id);
      res.json({ user: toPublicUser(user, starCount) });
    } catch (err) {
      next(err);
    }
  },
};
