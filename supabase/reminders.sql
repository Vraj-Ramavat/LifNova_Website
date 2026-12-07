-- LIFNOVA — reminders & push notifications (run after schema.sql). Safe to run more than once.
-- The scheduler (pg_cron → send-reminders edge function) is set up separately: see supabase/README-reminders.md

create table if not exists reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  title text not null,
  body text,
  kind text not null default 'custom',          -- custom | task | habit | workout | water | goal
  link text,                                     -- in-app path opened from the notification
  time_of_day time not null,
  tz text not null default 'Asia/Kolkata',
  repeat text not null default 'once' check (repeat in ('once', 'daily', 'days')),
  days int[] not null default '{}',              -- ISO weekdays 1=Mon … 7=Sun (repeat = 'days')
  on_date date,                                  -- repeat = 'once'
  enabled boolean not null default true,
  next_at timestamptz,
  last_sent_at timestamptz,
  action_token uuid not null default gen_random_uuid(),
  created_at timestamptz default now()
);
create index if not exists reminders_due on reminders (next_at) where enabled;

create table if not exists push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  created_at timestamptz default now()
);

-- next time a reminder should fire, strictly after p_after, in the user's own time zone
create or replace function reminder_next_after(p_time time, p_tz text, p_repeat text, p_days int[], p_date date, p_after timestamptz)
returns timestamptz language plpgsql stable set search_path = public as $$
declare
  local_day date := (p_after at time zone p_tz)::date;
  cand timestamp;
  i int;
begin
  if p_repeat = 'once' then
    if p_date is null then return null; end if;
    cand := p_date + p_time;
    if (cand at time zone p_tz) > p_after then return cand at time zone p_tz; end if;
    return null;
  end if;
  for i in 0..8 loop
    cand := (local_day + i) + p_time;
    if (cand at time zone p_tz) > p_after
       and (p_repeat = 'daily' or extract(isodow from local_day + i)::int = any(p_days)) then
      return cand at time zone p_tz;
    end if;
  end loop;
  return null;
end $$;

create or replace function reminders_set_next() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.enabled then
    new.next_at := reminder_next_after(new.time_of_day, new.tz, new.repeat, new.days, new.on_date, now());
  else
    new.next_at := null;
  end if;
  return new;
end $$;
drop trigger if exists reminders_next on reminders;
create trigger reminders_next before insert or update of time_of_day, tz, repeat, days, on_date, enabled
  on reminders for each row execute function reminders_set_next();

-- called by the send-reminders edge function (service role only): take due reminders and schedule the next one
create or replace function claim_due_reminders() returns setof reminders
language sql security definer set search_path = public as $$
  with due as (
    select id from reminders where enabled and next_at <= now()
    order by next_at for update skip locked limit 500
  )
  update reminders r set
    last_sent_at = now(),
    next_at = reminder_next_after(r.time_of_day, r.tz, r.repeat, r.days, r.on_date, now())
  from due where r.id = due.id
  returning r.*;
$$;
revoke all on function claim_due_reminders() from public, anon, authenticated;

-- Snooze straight from the notification (the token is a random secret per reminder)
create or replace function reminder_action(p_token uuid, p_action text, p_minutes int default 10) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_action = 'snooze' then
    update reminders set next_at = now() + make_interval(mins => least(greatest(p_minutes, 1), 120))
      where action_token = p_token;
  end if;
end $$;
grant execute on function reminder_action(uuid, text, int) to anon, authenticated;

-- register this browser/phone for push (moves the endpoint to whoever is signed in)
create or replace function save_push_subscription(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  delete from push_subscriptions where endpoint = p_endpoint;
  insert into push_subscriptions (user_id, endpoint, p256dh, auth) values (auth.uid(), p_endpoint, p_p256dh, p_auth);
end $$;
grant execute on function save_push_subscription(text, text, text) to authenticated;

alter table reminders enable row level security;
alter table push_subscriptions enable row level security;

drop policy if exists "reminders: owner" on reminders;
create policy "reminders: owner" on reminders for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "push: owner read" on push_subscriptions;
create policy "push: owner read" on push_subscriptions for select using (user_id = auth.uid());
drop policy if exists "push: owner delete" on push_subscriptions;
create policy "push: owner delete" on push_subscriptions for delete using (user_id = auth.uid());
