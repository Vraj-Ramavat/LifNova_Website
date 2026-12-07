-- LIFNOVA — Supabase schema
-- Run this once in Supabase → SQL Editor, then set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.
-- Privacy model:
--   user_docs      → only the owner can read/write (the full planner)
--   partner_views  → owner writes; owner + linked partner can read (only what privacy toggles allow)
--   shared_docs    → both partners read/write (joint goals, weekly challenge)
--   suggestions    → partner proposes a change, only the owner can accept/decline

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  name text,
  plan text not null default 'member',
  created_at timestamptz default now()
);

create table if not exists user_docs (
  user_id uuid primary key references auth.users on delete cascade,
  doc jsonb not null,
  updated_at timestamptz default now()
);

create table if not exists partner_views (
  user_id uuid primary key references auth.users on delete cascade,
  view jsonb not null,
  updated_at timestamptz default now()
);

create table if not exists pairs (
  id uuid primary key default gen_random_uuid(),
  user_a uuid not null unique references auth.users on delete cascade,
  user_b uuid not null unique references auth.users on delete cascade,
  created_at timestamptz default now(),
  check (user_a <> user_b)
);

create table if not exists invites (
  code text primary key,
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz default now()
);

create table if not exists shared_docs (
  pair_id uuid primary key references pairs on delete cascade,
  doc jsonb not null,
  updated_at timestamptz default now()
);

create table if not exists suggestions (
  id uuid primary key default gen_random_uuid(),
  pair_id uuid not null references pairs on delete cascade,
  from_user uuid not null references auth.users on delete cascade,
  to_user uuid not null references auth.users on delete cascade,
  payload jsonb not null,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz default now()
);

create table if not exists founder_codes (
  code text primary key,
  uses_left int not null default 2
);
-- Your free founders' pass (you + your partner = 2 uses). Change the code!
insert into founder_codes (code, uses_left) values ('LIFNOVA-FOUNDERS', 2) on conflict do nothing;

-- helpers ------------------------------------------------------------------
create or replace function partner_of(me uuid) returns uuid
language sql stable security definer set search_path = public as $$
  select case when user_a = me then user_b else user_a end from pairs where user_a = me or user_b = me limit 1
$$;

create or replace function my_pair() returns uuid
language sql stable security definer set search_path = public as $$
  select id from pairs where user_a = auth.uid() or user_b = auth.uid() limit 1
$$;

-- new users get a profile row
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name) values (new.id, coalesce(new.raw_user_meta_data->>'name', 'Friend'));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- RPCs ---------------------------------------------------------------------
create or replace function create_invite() returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  delete from invites where user_id = auth.uid();
  c := 'NOVA-' || upper(substr(md5(random()::text), 1, 4)) || (10 + floor(random() * 89))::int;
  insert into invites (code, user_id) values (c, auth.uid());
  return c;
end $$;

create or replace function accept_invite(invite_code text) returns uuid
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
end $$;

create or replace function unlink_pair() returns void
language sql security definer set search_path = public as $$
  delete from pairs where auth.uid() in (user_a, user_b);
$$;

create or replace function redeem_founder_code(code text) returns void
language plpgsql security definer set search_path = public as $$
declare left_ int;
begin
  select uses_left into left_ from founder_codes f where f.code = redeem_founder_code.code for update;
  if left_ is null or left_ <= 0 then raise exception 'That founders’ code is not valid.'; end if;
  update founder_codes f set uses_left = uses_left - 1 where f.code = redeem_founder_code.code;
  update profiles set plan = 'founder' where id = auth.uid();
end $$;

-- Row level security ---------------------------------------------------------
alter table profiles enable row level security;
alter table user_docs enable row level security;
alter table partner_views enable row level security;
alter table pairs enable row level security;
alter table invites enable row level security;
alter table shared_docs enable row level security;
alter table suggestions enable row level security;
alter table founder_codes enable row level security; -- no policies: only reachable through the RPC

create policy "profile: me or partner read" on profiles for select using (id = auth.uid() or id = partner_of(auth.uid()));
create policy "profile: me update" on profiles for update using (id = auth.uid()) with check (id = auth.uid() and plan = (select plan from profiles p where p.id = auth.uid()));

create policy "docs: owner only" on user_docs for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "views: owner or partner read" on partner_views for select using (user_id = auth.uid() or user_id = partner_of(auth.uid()));
create policy "views: owner insert" on partner_views for insert with check (user_id = auth.uid());
create policy "views: owner update" on partner_views for update using (user_id = auth.uid());

create policy "pairs: members read" on pairs for select using (auth.uid() in (user_a, user_b));

create policy "invites: own" on invites for select using (user_id = auth.uid());

create policy "shared: members" on shared_docs for all using (pair_id = my_pair()) with check (pair_id = my_pair());

create policy "suggest: members read" on suggestions for select using (auth.uid() in (from_user, to_user));
create policy "suggest: send to partner" on suggestions for insert with check (from_user = auth.uid() and to_user = partner_of(auth.uid()) and pair_id = my_pair());
create policy "suggest: owner decides" on suggestions for update using (to_user = auth.uid());

-- realtime for live partner updates
alter publication supabase_realtime add table partner_views, shared_docs, suggestions, pairs;
