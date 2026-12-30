import { z } from 'zod';

export const ALLOWED_NEON_COLORS = [
  '#00f0ff',
  '#ff2bd6',
  '#39ff14',
  '#ffe600',
  '#b44cff',
] as const;

export const CANVAS_SIZE = 320;
export const MAX_WISH_LENGTH = 280;
export const MAX_STARS_PER_USER = 4;
export const MAX_STROKES = 200;
export const MAX_POINTS_PER_STROKE = 1000;
export const MAX_TOTAL_POINTS = 5000;

const neonColorSchema = z
  .string()
  .trim()
  .transform((val) => val.toLowerCase())
  .refine(
    (val): val is (typeof ALLOWED_NEON_COLORS)[number] =>
      (ALLOWED_NEON_COLORS as readonly string[]).includes(val),
    { message: 'Please select a valid neon color' }
  );

const emailSchema = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .min(1, 'Email is required')
  .max(254, 'Email is too long')
  .email('Please enter a valid email address');

export const signupSchema = z.object({
  email: emailSchema,
  password: z
    .string({ error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters')
    .regex(/[A-Za-z]/, 'Password must include at least one letter')
    .regex(/[0-9]/, 'Password must include at least one number'),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ error: 'Password is required' })
    .min(1, 'Password is required')
    .max(128, 'Password is too long'),
});

const strokePointSchema = z.object({
  x: z.number().finite().min(0, 'Stroke point out of bounds').max(CANVAS_SIZE, 'Stroke point out of bounds'),
  y: z.number().finite().min(0, 'Stroke point out of bounds').max(CANVAS_SIZE, 'Stroke point out of bounds'),
});

const strokeSchema = z.object({
  color: neonColorSchema.optional(),
  points: z
    .array(strokePointSchema)
    .min(1, 'Stroke must contain at least one point')
    .max(MAX_POINTS_PER_STROKE, `A single stroke cannot exceed ${MAX_POINTS_PER_STROKE} points`),
});

export const createStarSchema = z.object({
  drawing: z
    .array(strokeSchema, { error: 'Please draw a star before saving' })
    .min(1, 'Please draw a star before saving')
    .max(MAX_STROKES, `Drawing cannot exceed ${MAX_STROKES} strokes`)
    .refine(
      (strokes) => strokes.reduce((sum, s) => sum + s.points.length, 0) <= MAX_TOTAL_POINTS,
      { message: `Drawing is too complex (max ${MAX_TOTAL_POINTS} points)` }
    ),
  color: neonColorSchema,
  wish: z
    .string({ error: 'Wish is required' })
    .trim()
    .min(1, 'Please write a wish before saving')
    .max(MAX_WISH_LENGTH, `Wish must be at most ${MAX_WISH_LENGTH} characters`),
});

export const starIdSchema = z.string().uuid('Invalid star id');

export function formatZodError(error: z.ZodError): {
  error: string;
  fieldErrors: Record<string, string>;
} {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  const firstMessage = error.issues[0]?.message ?? 'Invalid input';
  return { error: firstMessage, fieldErrors };
}
