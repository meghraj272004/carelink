import type { CareLinkStateSnapshot } from '../types/carelink';

export interface ApiResult<T = CareLinkStateSnapshot> {
  ok: boolean;
  data?: T;
  error?: string;
}

export async function apiRequest<T = CareLinkStateSnapshot & { ok?: boolean; error?: string }>(
  url: string,
  options?: RequestInit
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers ?? {}),
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        error: typeof json?.error === 'string' ? json.error : `Request failed (${res.status})`,
      };
    }
    return { ok: true, data: json as T };
  } catch {
    return { ok: false, error: 'Network error: unable to reach CareLink API.' };
  }
}

export async function fetchCareLinkState(): Promise<CareLinkStateSnapshot | null> {
  const result = await apiRequest<CareLinkStateSnapshot>('/api/state', { method: 'GET' });
  return result.ok && result.data ? result.data : null;
}
