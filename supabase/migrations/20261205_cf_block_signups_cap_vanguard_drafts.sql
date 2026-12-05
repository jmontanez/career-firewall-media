-- Applied to production 2026-12-05 (migration cf_block_signups_cap_vanguard_drafts).
-- 1. The site has no logins. Refuse every new auth account so /auth/v1/signup can't be used to send
--    confirmation emails to arbitrary people. Undo: drop trigger cf_no_signups on auth.users;
create or replace function public.cf_no_signups()
returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'Sign-ups are closed' using errcode = '42501';
end;
$$;
revoke all on function public.cf_no_signups() from public, anon, authenticated;
drop trigger if exists cf_no_signups on auth.users;
create trigger cf_no_signups before insert on auth.users
  for each row execute function public.cf_no_signups();

-- 2. AI plan drafts: same per-minute cap as the other public tables (30 a minute, site-wide).
create index if not exists vanguard_drafts_created_at_idx on public.vanguard_drafts (created_at);
drop trigger if exists vanguard_drafts_cap on public.vanguard_drafts;
create trigger vanguard_drafts_cap before insert on public.vanguard_drafts
  for each row execute function public.cf_insert_cap('30');

-- 3. Drafts are only needed until the buyer's report first opens (the answers are then copied to
--    vanguard_purchases). Delete drafts older than 7 days, every day at 04:17 UTC.
select cron.unschedule(jobid) from cron.job where jobname = 'vanguard-drafts-purge';
select cron.schedule('vanguard-drafts-purge', '17 4 * * *',
  $$delete from public.vanguard_drafts where created_at < now() - interval '7 days'$$);
