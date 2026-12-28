import { pool } from '../config/db.js';
import type { UserRecord } from '../types/index.js';

export const userModel = {
  async findByEmail(email: string): Promise<UserRecord | null> {
    const result = await pool.query<UserRecord>(
      `SELECT id, email, password_hash, created_at
       FROM users
       WHERE email = $1`,
      [email]
    );
    return result.rows[0] ?? null;
  },

  async findById(id: string): Promise<Omit<UserRecord, 'password_hash'> | null> {
    const result = await pool.query<Omit<UserRecord, 'password_hash'>>(
      `SELECT id, email, created_at
       FROM users
       WHERE id = $1`,
      [id]
    );
    return result.rows[0] ?? null;
  },

  async create(email: string, passwordHash: string): Promise<Omit<UserRecord, 'password_hash'>> {
    const result = await pool.query<Omit<UserRecord, 'password_hash'>>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email, created_at`,
      [email, passwordHash]
    );
    return result.rows[0];
  },
};
