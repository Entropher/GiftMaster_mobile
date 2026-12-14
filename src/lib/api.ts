import { MutationCache, QueryCache, QueryClient, type QueryFunction } from '@tanstack/react-query';

import { toast } from '@/lib/toast';

// The live GiftMaster backend. The app uses the same session-cookie auth as the website:
// iOS and Android store the `connect.sid` cookie natively and send it on every request.
export const API_BASE_URL = 'https://giftmaster.pro';
export const SITE_URL = API_BASE_URL;

export const AUTH_USER_KEY = ['/api/auth/user'] as const;

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown> | undefined;

  constructor(status: number, message: string, data?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function toApiError(res: Response): Promise<ApiError> {
  const text = await res.text();
  let message = text || `Request failed (${res.status})`;
  let data: Record<string, unknown> | undefined;
  try {
    data = JSON.parse(text);
    if (data && typeof data.message === 'string') message = data.message;
  } catch {
    // Body wasn't JSON — keep the raw text.
  }
  return new ApiError(res.status, message, data);
}

export async function apiRequest<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    credentials: 'include',
  });
  if (!res.ok) throw await toApiError(res);
  return (await res.json()) as T;
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

// Same convention as the web app: the query key is the URL, split into parts.
// ["/api/gift-searches", id] -> GET /api/gift-searches/<id>
const defaultQueryFn: QueryFunction = ({ queryKey }) => apiRequest('GET', queryKey.join('/'));

// When any request comes back 401 the session has expired: mark the user as signed out,
// which makes the router switch to the welcome screen (like the web app's redirect to /login).
function handleUnauthorized(error: unknown) {
  if (!isUnauthorized(error)) return;
  if (queryClient.getQueryData(AUTH_USER_KEY) == null) return;
  queryClient.setQueryData(AUTH_USER_KEY, null);
  toast({ title: 'Unauthorized', description: 'You are logged out. Please sign in again.', variant: 'destructive' });
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleUnauthorized }),
  mutationCache: new MutationCache({ onError: handleUnauthorized }),
  defaultOptions: {
    queries: {
      queryFn: defaultQueryFn,
      staleTime: Infinity,
      retry: false,
      refetchOnWindowFocus: false,
    },
    mutations: { retry: false },
  },
});
