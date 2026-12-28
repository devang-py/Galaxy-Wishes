import { z } from 'zod';
import { MAX_WISH_LENGTH, NEON_COLORS } from '../constants/colors';
import type { FieldErrors } from '../services/api';
import type { Stroke } from '../types';

export const CANVAS_SIZE = 320;
export const MAX_STROKES = 200;
export const MAX_POINTS_PER_STROKE = 1000;
export const MAX_TOTAL_POINTS = 5000;

const ALLOWED_HEX = NEON_COLORS.map((c) => c.hex.toLowerCase());

const neonColorSchema = z
  .string()
  .trim()
  .transform((val) => val.toLowerCase())
  .refine((val) => ALLOWED_HEX.includes(val), {
    message: 'Please select a valid neon color',
  });

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, 'Email is required')
  .max(254, 'Email is too long')
  .email('Please enter a valid email address');

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, 'Password is required')
    .max(128, 'Password is too long'),
});

export const signupSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password must be at most 128 characters')
    .regex(/[A-Za-z]/, 'Password must include at least one letter')
    .regex(/[0-9]/, 'Password must include at least one number'),
});

const strokePointSchema = z.object({
  x: z.number().finite().min(0).max(CANVAS_SIZE),
  y: z.number().finite().min(0).max(CANVAS_SIZE),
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
    .array(strokeSchema)
    .min(1, 'Please draw your star before saving')
    .max(MAX_STROKES, `Drawing cannot exceed ${MAX_STROKES} strokes`)
    .refine(
      (strokes) => strokes.reduce((sum, s) => sum + s.points.length, 0) <= MAX_TOTAL_POINTS,
      { message: `Drawing is too complex (max ${MAX_TOTAL_POINTS} points)` }
    ),
  color: neonColorSchema,
  wish: z
    .string()
    .trim()
    .min(1, 'Please write a wish before saving')
    .max(MAX_WISH_LENGTH, `Wish must be at most ${MAX_WISH_LENGTH} characters`),
});

function toFieldErrors(error: z.ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

export function validateLoginInput(input: { email: string; password: string }) {
  const result = loginSchema.safeParse(input);
  if (!result.success) {
    return { ok: false as const, fieldErrors: toFieldErrors(result.error) };
  }
  return { ok: true as const, data: result.data };
}

export function validateSignupInput(input: { email: string; password: string }) {
  const result = signupSchema.safeParse(input);
  if (!result.success) {
    return { ok: false as const, fieldErrors: toFieldErrors(result.error) };
  }
  return { ok: true as const, data: result.data };
}

export function validateCreateStarInput(input: {
  drawing: Stroke[];
  color: string;
  wish: string;
}) {
  const result = createStarSchema.safeParse(input);
  if (!result.success) {
    return { ok: false as const, fieldErrors: toFieldErrors(result.error) };
  }
  return { ok: true as const, data: result.data };
}
