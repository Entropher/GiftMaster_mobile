import { useQuery } from '@tanstack/react-query';

import { ApiError, AUTH_USER_KEY, queryClient } from '@/lib/api';
import { fetchCurrentUser } from '@/lib/data';
import { supabase } from '@/lib/supabase';
import type { User } from '@/lib/types';

// Returns the signed-in user, or null when signed out.
export function useAuth() {
  const { data, isLoading } = useQuery<User | null>({ queryKey: AUTH_USER_KEY, queryFn: fetchCurrentUser });
  return { user: data ?? null, isLoading, isAuthenticated: !!data };
}

function clearSignedInData() {
  queryClient.setQueryData(AUTH_USER_KEY, null);
  queryClient.removeQueries({ predicate: (q) => q.queryKey[0] !== AUTH_USER_KEY[0] });
}

// Keep the app in step with Supabase's login session: signing in elsewhere in the app, signing out,
// or the session expiring. setTimeout lets the Supabase call that caused the event finish first.
supabase.auth.onAuthStateChange((event) => {
  setTimeout(() => {
    if (event === 'SIGNED_OUT') clearSignedInData();
    else if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
      queryClient.invalidateQueries({ queryKey: AUTH_USER_KEY });
    }
  }, 0);
});

export async function signIn(email: string, password: string): Promise<User> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === 'email_not_confirmed') {
      throw new ApiError(403, 'Please activate your account first. Check your inbox for the activation link.', {
        needsVerification: true,
        email,
      });
    }
    if (error.code === 'invalid_credentials') throw new ApiError(400, 'Invalid email or password');
    throw new ApiError(error.status ?? 0, error.message);
  }
  const user = await fetchCurrentUser();
  if (!user) throw new ApiError(500, 'Could not load your account. Please try again.');
  return user;
}

// Creates the account; Supabase emails an activation link before the first sign-in.
export async function signUp(input: { email: string; password: string; firstName: string; lastName?: string }) {
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: { data: { first_name: input.firstName, last_name: input.lastName ?? null } },
  });
  if (error) throw new ApiError(error.status ?? 0, error.message);
  // Supabase doesn't reveal whether an email is already registered; an empty identities list means it is.
  if (data.user?.identities?.length === 0) {
    throw new ApiError(409, 'An account with this email already exists. Please sign in instead.');
  }
  return { email: input.email };
}

export async function resendActivation(email: string) {
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  if (error) throw new ApiError(error.status ?? 0, error.message);
}

export async function logout() {
  await supabase.auth.signOut();
  clearSignedInData();
}
