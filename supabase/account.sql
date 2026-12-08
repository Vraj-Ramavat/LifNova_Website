-- LIFNOVA — account deletion (run once in the SQL Editor). Safe to run more than once.
-- Deletes the signed-in user. Everything linked to them is removed by "on delete cascade":
-- profile, planner, partner summary, partner link (and joint goals), invites, suggestions,
-- reminders and push subscriptions.
create or replace function delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Sign in first.'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function delete_my_account() from public, anon;
grant execute on function delete_my_account() to authenticated;
