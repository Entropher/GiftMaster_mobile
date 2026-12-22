-- Birthdays the user wants to remember (the Dates tab). Only month and day are stored: the app
-- schedules yearly reminders on the phone from this list, so the year isn't needed.

create table public.birthdays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 80),
  month smallint not null check (month between 1 and 12),
  day smallint not null check (day between 1 and 31),
  created_at timestamptz not null default now()
);
create index birthdays_user_id_idx on public.birthdays (user_id);

alter table public.birthdays enable row level security;

grant select, insert, delete on public.birthdays to authenticated;
grant all on public.birthdays to service_role;

create policy "Users read their own birthdays" on public.birthdays
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add their own birthdays" on public.birthdays
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users delete their own birthdays" on public.birthdays
  for delete to authenticated using ((select auth.uid()) = user_id);
