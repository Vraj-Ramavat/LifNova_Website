-- LIFNOVA — single-statement version of schema.sql.
-- Use this where only ONE statement can run at a time (e.g. Vercel's Supabase "Query" box).
-- Safe to run more than once. Turn "Read-only" OFF first.
do $do$
begin
  execute $q$create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  name text,
  plan text not null default 'member',
  created_at timestamptz default now()
)$q$;
  execute $q$create table if not exists user_docs (
  user_id uuid primary key references auth.users on delete cascade,
  doc jsonb not null,
  updated_at timestamptz default now()
)$q$;
  execute $q$create table if not exists partner_views (
  user_id uuid primary key references auth.users on delete cascade,
  view jsonb not null,
  updated_at timestamptz default now()
)$q$;
  execute $q$create table if not exists pairs (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null unique references auth.users on delete cascade,
  user_b uuid not null unique references auth.users on delete cascade,
  created_at timestamptz default now(),
  check (user_a <> user_b)
)$q$;
  execute $q$create table if not exists invites (
  code text primary key,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz default now()
)$q$;
  execute $q$create table if not exists shared_docs (
  pair_id uuid primary key references pairs on delete cascade,
  doc jsonb not null,
  updated_at timestamptz default now()
)$q$;
  execute $q$create table if not exists suggestions (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null references pairs on delete cascade,
  from_user uuid not null references auth.users on delete cascade,
  to_user uuid not null references auth.users on delete cascade,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz default now()
)$q$;
  execute $q$create table if not exists founder_codes (
  code text primary key,
  uses_left int not null default 2
)$q$;
  execute $q$create or replace function partner_of(me uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select case when user_a = me then user_b else user_a end from pairs where user_a = me or user_b = me limit 1
$$$q$;
  execute $q$create or replace function my_pair() returns uuid
language sql stable security definer set search_path = public as $$
  select id from pairs where user_a = auth.uid() or user_b = auth.uid() limit 1
$$$q$;
  execute $q$create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name) values (new.id, coalesce(new.raw_user_meta_data->>'name', 'Friend'));
  return new;
end $$$q$;
  execute $q$drop trigger if exists on_auth_user_created on auth.users$q$;
  execute $q$create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user()$q$;
  execute $q$create or replace function create_invite() returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  delete from invites where user_id = auth.uid();
  c := 'NOVA-' || upper(substr(md5(random()::text), 1, 4)) || (10 + floor(random() * 89))::int;
  insert into invites (code, user_id) values (c, auth.uid());
  return c;
end $$$q$;
  execute $q$create or replace function accept_invite(invite_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inviter uuid; pid uuid;
begin
  select user_id into inviter from invites where code = invite_code;
  if inviter is null then raise exception 'That invite code was not found.'; end if;
  if inviter = auth.uid() then raise exception 'That is your own invite code — send it to your partner.'; end if;
  if exists (select 1 from pairs where auth.uid() in (user_a, user_b) or inviter in (user_a, user_b)) then
    raise exception 'One of you is already linked to a partner.';
  end if;
  insert into pairs (user_a, user_b) values (inviter, auth.uid()) returning id into pid;
  insert into shared_docs (pair_id, doc) values (pid, '{"goals":[],"challenge":{"title":"Work out 4 times each this week","target":4},"cheers":[]}');
  delete from invites where code = invite_code;
  return pid;
end $$$q$;
  execute $q$create or replace function unlink_pair() returns void
language sql security definer set search_path = public as $$
  delete from pairs where auth.uid() in (user_a, user_b);
$$$q$;
  execute $q$create or replace function redeem_founder_code(code text) returns void
language plpgsql security definer set search_path = public as $$
declare left_ int;
begin
  select uses_left into left_ from founder_codes f where f.code = redeem_founder_code.code for update;
  if left_ is null or left_ <= 0 then raise exception 'That founders’ code is not valid.'; end if;
  update founder_codes f set uses_left = uses_left - 1 where f.code = redeem_founder_code.code;
  update profiles set plan = 'founder' where id = auth.uid();
end $$$q$;
  execute $q$alter table profiles enable row level security$q$;
  execute $q$alter table user_docs enable row level security$q$;
  execute $q$alter table partner_views enable row level security$q$;
  execute $q$alter table pairs enable row level security$q$;
  execute $q$alter table invites enable row level security$q$;
  execute $q$alter table shared_docs enable row level security$q$;
  execute $q$alter table suggestions enable row level security$q$;
  execute $q$alter table founder_codes enable row level security$q$;
  execute $q$drop policy if exists "profile: me or partner read" on profiles$q$;
  execute $q$create policy "profile: me or partner read" on profiles for select using (id = auth.uid() or id = partner_of(auth.uid()))$q$;
  execute $q$drop policy if exists "profile: me update" on profiles$q$;
  execute $q$create policy "profile: me update" on profiles for update using (id = auth.uid()) with check (id = auth.uid() and plan = (select plan from profiles p where p.id = auth.uid()))$q$;
  execute $q$drop policy if exists "docs: owner only" on user_docs$q$;
  execute $q$create policy "docs: owner only" on user_docs for all using (user_id = auth.uid()) with check (user_id = auth.uid())$q$;
  execute $q$drop policy if exists "views: owner or partner read" on partner_views$q$;
  execute $q$create policy "views: owner or partner read" on partner_views for select using (user_id = auth.uid() or user_id = partner_of(auth.uid()))$q$;
  execute $q$drop policy if exists "views: owner insert" on partner_views$q$;
  execute $q$create policy "views: owner insert" on partner_views for insert with check (user_id = auth.uid())$q$;
  execute $q$drop policy if exists "views: owner update" on partner_views$q$;
  execute $q$create policy "views: owner update" on partner_views for update using (user_id = auth.uid())$q$;
  execute $q$drop policy if exists "pairs: members read" on pairs$q$;
  execute $q$create policy "pairs: members read" on pairs for select using (auth.uid() in (user_a, user_b))$q$;
  execute $q$drop policy if exists "invites: own" on invites$q$;
  execute $q$create policy "invites: own" on invites for select using (user_id = auth.uid())$q$;
  execute $q$drop policy if exists "shared: members" on shared_docs$q$;
  execute $q$create policy "shared: members" on shared_docs for all using (pair_id = my_pair()) with check (pair_id = my_pair())$q$;
  execute $q$drop policy if exists "suggest: members read" on suggestions$q$;
  execute $q$create policy "suggest: members read" on suggestions for select using (auth.uid() in (from_user, to_user))$q$;
  execute $q$drop policy if exists "suggest: send to partner" on suggestions$q$;
  execute $q$create policy "suggest: send to partner" on suggestions for insert with check (from_user = auth.uid() and to_user = partner_of(auth.uid()) and pair_id = my_pair())$q$;
  execute $q$drop policy if exists "suggest: owner decides" on suggestions$q$;
  execute $q$create policy "suggest: owner decides" on suggestions for update using (to_user = auth.uid())$q$;
  begin
    execute $q$alter publication supabase_realtime add table partner_views$q$;
  exception when others then null;
  end;
  begin
    execute $q$alter publication supabase_realtime add table shared_docs$q$;
  exception when others then null;
  end;
  begin
    execute $q$alter publication supabase_realtime add table suggestions$q$;
  exception when others then null;
  end;
  begin
    execute $q$alter publication supabase_realtime add table pairs$q$;
  exception when others then null;
  end;
end
$do$;
