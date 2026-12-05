# Handling a "Delete my data" request

Promise on the privacy page (docs/privacy/#delete): done within 30 days, and we email the person when it's done. Most requests take 5 minutes.

## 1. Check it's really them
- The request should come from the email address being deleted. If it came from a different address, reply to the address being deleted and ask them to confirm. Don't delete until they do.
- Never delete based on a web form, a DM, or a phone call alone.

## 2. Look up what we hold
Run in Supabase (project `hixdlykszbcerlccvhkq`, SQL editor), replacing the email:

```sql
with e as (select lower('person@example.com') as email)
select 'cf_waitlist' t, count(*) from cf_waitlist, e where lower(cf_waitlist.email)=e.email
union all select 'cf_audit_requests', count(*) from cf_audit_requests, e where lower(cf_audit_requests.email)=e.email
union all select 'cf_deliveries', count(*) from cf_deliveries, e where lower(cf_deliveries.email)=e.email
union all select 'vanguard_purchases', count(*) from vanguard_purchases, e where lower(vanguard_purchases.email)=e.email;
```

`cf_site_events` holds no email; usage events are tied only to a random browser ID, so there is nothing to look up.

`vanguard_drafts` holds AI plan answers and company names but no email. To find theirs: in Stripe, open each of their checkout sessions and copy `client_reference_id`; that is the draft id. Free scorecard users who never paid can't be matched to a draft without that id.

## 3. Delete or strip it

```sql
begin;
-- Lists, waitlists and free kit signups: delete outright.
delete from cf_waitlist where lower(email)=lower('person@example.com');
delete from cf_audit_requests where lower(email)=lower('person@example.com');
-- Orders: keep the bare order row (order number, product, dates) for tax records; remove the email and answers.
update cf_deliveries set email=null where lower(email)=lower('person@example.com');
update vanguard_purchases set email=null, inputs='{}'::jsonb where lower(email)=lower('person@example.com');
-- AI plan drafts: one line per client_reference_id found in Stripe.
delete from vanguard_drafts where id='<client_reference_id>';
commit;
```

Re-run step 2. Every count should be 0.

## 4. Stripe
- **Active Job Scout subscription?** Cancel it first (Stripe dashboard → Customers → the customer → cancel subscription), or they keep being billed. Tell them you did.
- **Stripe customer record:** Stripe keeps payment records for tax and fraud rules. If they ask for Stripe's copy to go too, use Stripe dashboard → the customer → "Delete customer" only after any subscription is cancelled and no refund is pending. Note: Stripe still retains transaction records it is legally required to keep.

## 5. Gmail and other copies
- Delete their past emails in theaicareerfirewall@gmail.com except this request and your reply (keep those as proof the request was handled).
- Remove them from any email tool or spreadsheet list if one is in use.

## 6. Reply

> Done. We've deleted your email and answers from our lists and records. We keep only the bare record of any purchase (order number, product, date and amount), because tax rules require it. [If relevant: Your Job Scout subscription is cancelled and you won't be charged again.] Thanks for trying The AI Career Firewall.

## 7. Log it
Add a line below: date received, date done, what was deleted. Don't write the person's email here; this repo is public.

| Received | Done | Tables touched | Stripe |
|---|---|---|---|
