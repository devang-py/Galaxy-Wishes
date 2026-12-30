const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';
const REQUEST_TIMEOUT_MS = 15000;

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

function getFallbackStatusMessage(status: number): string {
  if (status === 401) return 'Please log in to continue.';
  if (status === 403) return 'You do not have permission to do that.';
  if (status === 404) return 'The requested item was not found.';
  if (status === 502 || status === 503 || status === 504) {
    return 'Service is temporarily unavailable. Please try again.';
  }
  if (status >= 500) return 'Something went wrong on the server. Please try again.';
  return 'Request failed';
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      credentials: 'include',
      signal: options.signal ?? controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers ?? {}),
      },
    });

    if (response.status === 204) {
      return undefined as T;
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const message =
        typeof data?.error === 'string' && data.error.trim()
          ? data.error
          : getFallbackStatusMessage(response.status);
      const fieldErrors =
        data?.fieldErrors && typeof data.fieldErrors === 'object'
          ? (data.fieldErrors as FieldErrors)
          : undefined;
      throw new ApiError(message, response.status, fieldErrors);
    }

    return data as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Request timed out. Please try again.', 408);
    }
    throw new ApiError(
      'Unable to reach the server. Check your connection and try again.',
      0
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}
