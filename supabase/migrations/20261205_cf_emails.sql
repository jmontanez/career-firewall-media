-- One row per order emailed by the cf-email webhook. The primary key stops duplicate emails on Stripe retries.
-- Only the service role (the edge function) touches it: RLS on, no policies.
create table if not exists public.cf_emails (
  session_id text primary key check (length(session_id) <= 220),
  product text not null check (length(product) <= 60),
  status text not null check (length(status) <= 40),
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
alter table public.cf_emails enable row level security;
revoke all on public.cf_emails from anon, authenticated;
grant select, insert, update, delete on public.cf_emails to service_role;
