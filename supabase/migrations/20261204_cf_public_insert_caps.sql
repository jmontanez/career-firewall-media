-- Stop scripted floods on the three public insert-only tables.
-- 1. One waitlist row per email per product (the site already treats 409 as success).
-- 2. A per-table cap on rows per minute. Over the cap, PostgREST answers 429 (SQLSTATE PT429).
--    Real traffic peaks so far: 9 events/min, 1 waitlist row/min.
-- shortcut: the cap is site-wide, not per visitor, so a flood also blocks real signups for that minute; add Turnstile if that happens.

create unique index if not exists cf_waitlist_email_product_uniq
  on public.cf_waitlist (lower(email), product);

create index if not exists cf_waitlist_created_at_idx on public.cf_waitlist (created_at);
create index if not exists cf_audit_requests_created_at_idx on public.cf_audit_requests (created_at);
create index if not exists cf_site_events_created_at_idx on public.cf_site_events (created_at);

create or replace function public.cf_insert_cap()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  cap int := tg_argv[0]::int;
  n int;
begin
  execute format('select count(*) from public.%I where created_at > now() - interval ''1 minute''', tg_table_name)
    into n;
  if n >= cap then
    raise exception 'Too many requests, try again in a minute' using errcode = 'PT429';
  end if;
  return new;
end;
$$;

revoke all on function public.cf_insert_cap() from public, anon, authenticated;

drop trigger if exists cf_waitlist_cap on public.cf_waitlist;
create trigger cf_waitlist_cap before insert on public.cf_waitlist
  for each row execute function public.cf_insert_cap('20');

drop trigger if exists cf_audit_requests_cap on public.cf_audit_requests;
create trigger cf_audit_requests_cap before insert on public.cf_audit_requests
  for each row execute function public.cf_insert_cap('10');

drop trigger if exists cf_site_events_cap on public.cf_site_events;
create trigger cf_site_events_cap before insert on public.cf_site_events
  for each row execute function public.cf_insert_cap('300');
