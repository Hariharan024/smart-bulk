/**
 * Resident app API client.
 *
 * The base URL defaults to the local API. Override it with
 * EXPO_PUBLIC_API_URL when the API isn't on localhost (for example when
 * opening the app from a phone on your LAN).
 */

const API_ROOT = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/+$/, '');

export const ADMIN_CONSOLE_URL = (
  process.env.EXPO_PUBLIC_ADMIN_URL || 'http://localhost:5173'
).replace(/\/+$/, '');

export class ApiError extends Error {
  status: number;
  details?: unknown;

  constructor(message: string, status: number, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
};

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token } = options;

  let response: Response;
  try {
    response = await fetch(`${API_ROOT}/api${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Could not reach the Smart Bulk API. Check that the server is running on port 4000.',
      0
    );
  }

  let data: unknown = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = (data as { error?: { message?: string; details?: unknown } } | null)?.error;
    throw new ApiError(
      error?.message || `Request failed (${response.status}).`,
      response.status,
      error?.details
    );
  }

  return data as T;
}
