-- GiftMaster database.
--
-- Accounts live in Supabase Auth (auth.users). public.profiles holds the app's data for each account.
-- Every table has Row Level Security: the app, which uses the publishable key, only sees the signed-in
-- user's own rows. Credits, admin rights and AI suggestions are written only by the Edge Functions,
-- which use the secret key (the service_role database role).

-- ─── Tables ─────────────────────────────────────────────────────────────────

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  first_name text,
  last_name text,
  auth_provider text not null default 'local',
  credits integer not null default 0 check (credits >= 0),
  free_searches_remaining integer not null default 2 check (free_searches_remaining >= 0),
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.gift_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  recipient_age text not null,
  recipient_gender text,
  interests text not null,
  relationship text not null,
  occasion text not null,
  budget text not null,
  additional_notes text,
  favorite_color text,
  living_situation text,
  life_milestone text,
  aesthetic text,
  gift_type text,
  avoid_gifts text,
  dislikes text,
  funny_gift_acceptable text,
  occasion_tone text,
  created_at timestamptz not null default now()
);
create index gift_searches_user_id_idx on public.gift_searches (user_id, created_at desc);

create table public.gift_suggestions (
  id uuid primary key default gen_random_uuid(),
  search_id uuid not null references public.gift_searches (id) on delete cascade,
  title text not null,
  description text not null,
  budget_range text not null,
  category text,
  image_url text,
  shopping_source text,
  created_at timestamptz not null default now()
);
create index gift_suggestions_search_id_idx on public.gift_suggestions (search_id);

create table public.saved_gifts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  suggestion_id uuid not null references public.gift_suggestions (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, suggestion_id)
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('purchase', 'spend', 'adjustment')),
  amount_credits integer not null,
  amount_usd numeric(10, 2),
  paddle_transaction_id text,
  status text not null default 'pending' check (status in ('pending', 'completed', 'failed', 'refunded')),
  created_at timestamptz not null default now()
);
create index transactions_user_id_idx on public.transactions (user_id, created_at desc);

create table public.user_preferences (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  default_budget text,
  email_notifications boolean not null default true
);

-- Admin panel second factor: whether an admin has entered the shared admin username/password,
-- and failed attempts for rate limiting. Only the admin Edge Function reads or writes this table.
create table public.admin_sessions (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  unlocked_until timestamptz,
  failed_attempts integer not null default 0,
  first_failed_at timestamptz
);

-- ─── Access rules ───────────────────────────────────────────────────────────

alter table public.profiles enable row level security;
alter table public.gift_searches enable row level security;
alter table public.gift_suggestions enable row level security;
alter table public.saved_gifts enable row level security;
alter table public.transactions enable row level security;
alter table public.user_preferences enable row level security;
alter table public.admin_sessions enable row level security;

-- Signed-out visitors get nothing; signed-in users get only what the app needs.
revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;

grant select on public.profiles to authenticated;
grant select, delete on public.gift_searches to authenticated;
grant select on public.gift_suggestions to authenticated;
grant select, insert, delete on public.saved_gifts to authenticated;
grant select on public.transactions to authenticated;
grant select, insert, update on public.user_preferences to authenticated;

create policy "Users read their own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create policy "Users read their own searches" on public.gift_searches
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users delete their own searches" on public.gift_searches
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read suggestions from their own searches" on public.gift_suggestions
  for select to authenticated using (
    exists (
      select 1 from public.gift_searches s
      where s.id = search_id and s.user_id = (select auth.uid())
    )
  );

create policy "Users read their own saved gifts" on public.saved_gifts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users save suggestions from their own searches" on public.saved_gifts
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and exists (
      select 1 from public.gift_suggestions g
      join public.gift_searches s on s.id = g.search_id
      where g.id = suggestion_id and s.user_id = (select auth.uid())
    )
  );
create policy "Users remove their own saved gifts" on public.saved_gifts
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Users read their own transactions" on public.transactions
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Users read their own preferences" on public.user_preferences
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users create their own preferences" on public.user_preferences
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users update their own preferences" on public.user_preferences
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- ─── New accounts ───────────────────────────────────────────────────────────

-- Creates the profile when someone signs up. The app sends first_name / last_name as sign-up metadata.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, first_name, last_name, auth_provider)
  values (
    new.id,
    new.email,
    nullif(left(trim(new.raw_user_meta_data ->> 'first_name'), 60), ''),
    nullif(left(trim(new.raw_user_meta_data ->> 'last_name'), 60), ''),
    case
      when coalesce(new.raw_app_meta_data ->> 'provider', 'email') = 'email' then 'local'
      else new.raw_app_meta_data ->> 'provider'
    end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ─── Functions used by the Edge Functions (secret key only) ─────────────────

-- Pays for one gift search: a free search first, otherwise one credit. Admins search for free.
-- Raises NO_CREDITS when the user has neither.
create function public.spend_search_credit(p_user_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_profile public.profiles;
begin
  select * into v_profile from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'USER_NOT_FOUND';
  end if;

  if v_profile.is_admin then
    return;
  end if;

  if v_profile.free_searches_remaining > 0 then
    update public.profiles set free_searches_remaining = free_searches_remaining - 1 where id = p_user_id;
    insert into public.transactions (user_id, type, amount_credits, status)
    values (p_user_id, 'spend', 0, 'completed');
  elsif v_profile.credits > 0 then
    update public.profiles set credits = credits - 1 where id = p_user_id;
    insert into public.transactions (user_id, type, amount_credits, status)
    values (p_user_id, 'spend', -1, 'completed');
  else
    raise exception 'NO_CREDITS';
  end if;
end;
$$;

create function public.admin_stats()
returns json
language sql
stable
set search_path = ''
as $$
  select json_build_object(
    'totalUsers', (select count(*) from public.profiles),
    'newUsersLast7Days', (select count(*) from public.profiles where created_at >= now() - interval '7 days'),
    'totalAdmins', (select count(*) from public.profiles where is_admin),
    'totalSearches', (select count(*) from public.gift_searches),
    'searchesLast7Days', (select count(*) from public.gift_searches where created_at >= now() - interval '7 days'),
    'totalSuggestions', (select count(*) from public.gift_suggestions),
    'totalSavedGifts', (select count(*) from public.saved_gifts),
    'totalCreditsPurchased', (
      select coalesce(sum(amount_credits), 0) from public.transactions
      where type = 'purchase' and status = 'completed'
    ),
    'totalRevenueUsd', (
      select coalesce(sum(amount_usd), 0) from public.transactions
      where type = 'purchase' and status = 'completed'
    ),
    'totalCompletedPurchases', (
      select count(*) from public.transactions
      where type = 'purchase' and status = 'completed'
    )
  );
$$;

create function public.admin_list_users()
returns table (
  id uuid,
  email text,
  "firstName" text,
  "lastName" text,
  "authProvider" text,
  credits integer,
  "freeSearchesRemaining" integer,
  "isAdmin" boolean,
  "createdAt" timestamptz,
  "searchCount" integer,
  "savedCount" integer
)
language sql
stable
set search_path = ''
as $$
  select
    p.id,
    p.email,
    p.first_name,
    p.last_name,
    p.auth_provider,
    p.credits,
    p.free_searches_remaining,
    p.is_admin,
    p.created_at,
    (select count(*)::int from public.gift_searches s where s.user_id = p.id),
    (select count(*)::int from public.saved_gifts g where g.user_id = p.id)
  from public.profiles p
  order by p.created_at desc;
$$;

-- Postgres lets everyone run new functions by default; keep these to the Edge Functions.
revoke execute on function public.spend_search_credit(uuid) from public, anon, authenticated;
revoke execute on function public.admin_stats() from public, anon, authenticated;
revoke execute on function public.admin_list_users() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.spend_search_credit(uuid) to service_role;
grant execute on function public.admin_stats() to service_role;
grant execute on function public.admin_list_users() to service_role;
