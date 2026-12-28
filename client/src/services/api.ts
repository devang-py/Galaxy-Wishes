const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export type FieldErrors = Record<string, string>;

export interface ApiErrorPayload {
  message: string;
  status: number;
  fieldErrors?: FieldErrors;
}

export class ApiError extends Error {
  status: number;
  fieldErrors?: FieldErrors;

  constructor(message: string, status: number, fieldErrors?: FieldErrors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export function toApiErrorPayload(err: unknown, fallback = 'Request failed'): ApiErrorPayload {
  if (err instanceof ApiError) {
    return {
      message: err.message,
      status: err.status,
      fieldErrors: err.fieldErrors,
    };
  }
  return {
    message: err instanceof Error ? err.message : fallback,
    status: 0,
  };
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = typeof data?.error === 'string' ? data.error : 'Request failed';
    const fieldErrors =
      data?.fieldErrors && typeof data.fieldErrors === 'object'
        ? (data.fieldErrors as FieldErrors)
        : undefined;
    throw new ApiError(message, response.status, fieldErrors);
  }

  return data as T;
}
