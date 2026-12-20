import { FunctionsHttpError } from '@supabase/supabase-js';
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { supabase } from '@/lib/supabase';
import { toast } from '@/lib/toast';

// The website, which hosts the Terms / Privacy / Refund pages.
export const SITE_URL = 'https://giftmaster.pro';

export const AUTH_USER_KEY = ['auth-user'] as const;

export class ApiError extends Error {
  status: number;
  data: Record<string, unknown> | undefined;

  constructor(status: number, message: string, data?: Record<string, unknown>) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

// Calls one of the Edge Functions in supabase/functions (signed in as the current user).
export async function callFunction<T>(name: string, body: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(name, { body });
  if (!error) return data as T;
  if (error instanceof FunctionsHttpError) {
    const response = error.context as Response;
    const payload = await response.json().catch(() => undefined);
    const message = typeof payload?.message === 'string' ? payload.message : error.message;
    throw new ApiError(response.status, message, payload);
  }
  throw new ApiError(0, error.message);
}

// Returns a database query's rows, or throws its error as an ApiError.
export function unwrap<T>(result: { data: unknown; error: { message: string } | null; status: number }): T {
  if (result.error) throw new ApiError(result.status, result.error.message);
  return result.data as T;
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}

// When any request comes back 401 the session has expired: sign out locally, which makes the
// router switch to the welcome screen.
function handleUnauthorized(error: unknown) {
  if (!isUnauthorized(error)) return;
  if (queryClient.getQueryData(AUTH_USER_KEY) == null) return;
  supabase.auth.signOut({ scope: 'local' });
  toast({ title: 'Unauthorized', description: 'You are logged out. Please sign in again.', variant: 'destructive' });
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleUnauthorized }),
  mutationCache: new MutationCache({ onError: handleUnauthorized }),
  defaultOptions: {
    queries: {
      staleTime: Infinity,
      retry: false,
      refetchOnWindowFocus: false,
    },
    mutations: { retry: false },
  },
});
