import { pool } from '../config/db.js';
import type { StarRecord, Stroke } from '../types/index.js';

export type CreateWithLimitResult =
  | { status: 'created'; star: Omit<StarRecord, 'user_id'> }
  | { status: 'limit_reached' }
  | { status: 'user_not_found' };

export const starModel = {
  async findAllPublic(): Promise<Omit<StarRecord, 'user_id'>[]> {
    const result = await pool.query<Omit<StarRecord, 'user_id'>>(
      `SELECT id, drawing, color, wish, created_at
       FROM stars
       ORDER BY created_at DESC`
    );
    return result.rows;
  },

  async findAllByUserId(userId: string): Promise<Omit<StarRecord, 'user_id'>[]> {
    const result = await pool.query<Omit<StarRecord, 'user_id'>>(
      `SELECT id, drawing, color, wish, created_at
       FROM stars
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId]
    );
    return result.rows;
  },

  async findByIdAndUserId(
    starId: string,
    userId: string
  ): Promise<Omit<StarRecord, 'user_id'> | null> {
    const result = await pool.query<Omit<StarRecord, 'user_id'>>(
      `SELECT id, drawing, color, wish, created_at
       FROM stars
       WHERE id = $1 AND user_id = $2`,
      [starId, userId]
    );
    return result.rows[0] ?? null;
  },

  async countByUserId(userId: string): Promise<number> {
    const result = await pool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count
       FROM stars
       WHERE user_id = $1`,
      [userId]
    );
    return Number(result.rows[0]?.count ?? 0);
  },

  /**
   * Atomically locks the user's row in a transaction while counting and inserting
   * so simultaneous requests cannot exceed maxStars.
   */
  async createWithLimit(
    userId: string,
    drawing: Stroke[],
    color: string,
    wish: string,
    maxStars: number
  ): Promise<CreateWithLimitResult> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const lockResult = await client.query(
        `SELECT id FROM users WHERE id = $1 FOR UPDATE`,
        [userId]
      );
      if ((lockResult.rowCount ?? 0) === 0) {
        await client.query('ROLLBACK');
        return { status: 'user_not_found' };
      }

      const countResult = await client.query<{ count: string }>(
        `SELECT COUNT(*)::text AS count FROM stars WHERE user_id = $1`,
        [userId]
      );
      if (Number(countResult.rows[0]?.count ?? 0) >= maxStars) {
        await client.query('ROLLBACK');
        return { status: 'limit_reached' };
      }

      const insertResult = await client.query<Omit<StarRecord, 'user_id'>>(
        `INSERT INTO stars (user_id, drawing, color, wish)
         VALUES ($1, $2::jsonb, $3, $4)
         RETURNING id, drawing, color, wish, created_at`,
        [userId, JSON.stringify(drawing), color, wish]
      );

      await client.query('COMMIT');
      return { status: 'created', star: insertResult.rows[0] };
    } catch (err) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackErr) {
        console.error('[db] Rollback failed:', rollbackErr instanceof Error ? rollbackErr.message : rollbackErr);
      }
      throw err;
    } finally {
      client.release();
    }
  },

  async updateByIdAndUserId(
    starId: string,
    userId: string,
    drawing: Stroke[],
    color: string,
    wish: string
  ): Promise<Omit<StarRecord, 'user_id'> | null> {
    const result = await pool.query<Omit<StarRecord, 'user_id'>>(
      `UPDATE stars
       SET drawing = $3::jsonb, color = $4, wish = $5
       WHERE id = $1 AND user_id = $2
       RETURNING id, drawing, color, wish, created_at`,
      [starId, userId, JSON.stringify(drawing), color, wish]
    );
    return result.rows[0] ?? null;
  },

  async deleteByIdAndUserId(starId: string, userId: string): Promise<boolean> {
    const result = await pool.query(
      `DELETE FROM stars
       WHERE id = $1 AND user_id = $2`,
      [starId, userId]
    );
    return (result.rowCount ?? 0) > 0;
  },
};
