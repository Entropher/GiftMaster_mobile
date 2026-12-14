import { useQuery } from '@tanstack/react-query';

import { apiRequest, AUTH_USER_KEY, isUnauthorized, queryClient } from '@/lib/api';
import type { User } from '@/lib/types';

// Returns the signed-in user, or null when signed out (the server answers 401).
export function useAuth() {
  const { data, isLoading } = useQuery<User | null>({
    queryKey: AUTH_USER_KEY,
    queryFn: async () => {
      try {
        return await apiRequest<User>('GET', '/api/auth/user');
      } catch (error) {
        if (isUnauthorized(error)) return null;
        throw error;
      }
    },
  });

  return { user: data ?? null, isLoading, isAuthenticated: !!data };
}

export async function logout() {
  try {
    await apiRequest('POST', '/api/auth/logout');
  } catch {
    // Logout is idempotent — continue regardless.
  }
  queryClient.setQueryData(AUTH_USER_KEY, null);
  queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== AUTH_USER_KEY[0] });
}
