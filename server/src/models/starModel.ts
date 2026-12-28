import { pool } from '../config/db.js';
import type { StarRecord, Stroke } from '../types/index.js';

export const starModel = {
  async findAllPublic(): Promise<Omit<StarRecord, 'user_id'>[]> {
    const result = await pool.query<Omit<StarRecord, 'user_id'>>(
      `SELECT id, drawing, color, wish, created_at
       FROM stars
       ORDER BY created_at DESC`
    );
    return result.rows;
  },

  async findByUserId(userId: string): Promise<Omit<StarRecord, 'user_id'> | null> {
    const result = await pool.query<Omit<StarRecord, 'user_id'>>(
      `SELECT id, drawing, color, wish, created_at
       FROM stars
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId]
    );
    return result.rows[0] ?? null;
  },

  async existsByUserId(userId: string): Promise<boolean> {
    const result = await pool.query(
      `SELECT 1 FROM stars WHERE user_id = $1 LIMIT 1`,
      [userId]
    );
    return (result.rowCount ?? 0) > 0;
  },

  async create(
    userId: string,
    drawing: Stroke[],
    color: string,
    wish: string
  ): Promise<Omit<StarRecord, 'user_id'>> {
    const result = await pool.query<Omit<StarRecord, 'user_id'>>(
      `INSERT INTO stars (user_id, drawing, color, wish)
       VALUES ($1, $2::jsonb, $3, $4)
       RETURNING id, drawing, color, wish, created_at`,
      [userId, JSON.stringify(drawing), color, wish]
    );
    return result.rows[0];
  },
};
