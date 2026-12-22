-- Push notifications. Each phone that allows notifications gets an Expo push token (its address for
-- push messages); the app registers it here for the signed-in user. Edge Functions read this table
-- with the secret key to send messages (supabase/functions/_shared/push.ts).

create table public.push_tokens (
  token text primary key check (token ~ '^ExponentPushToken\[.+\]$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  updated_at timestamptz not null default now()
);
create index push_tokens_user_id_idx on public.push_tokens (user_id);

alter table public.push_tokens enable row level security;

grant all on public.push_tokens to service_role;
grant delete on public.push_tokens to authenticated;

-- On sign-out the app removes its phone's token, so the next account to sign in there doesn't get
-- the previous user's notifications.
create policy "Users remove their own phones" on public.push_tokens
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Saves this phone's token for the signed-in user. A phone belongs to whoever signed in on it last,
-- which a plain insert couldn't do: the row may still belong to the previous account.
create function public.register_push_token(p_token text)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.push_tokens (token, user_id)
  values (p_token, auth.uid())
  on conflict (token) do update set user_id = excluded.user_id, updated_at = now();
$$;

revoke execute on function public.register_push_token(text) from public, anon;
grant execute on function public.register_push_token(text) to authenticated;
