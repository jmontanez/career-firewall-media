# Planning note: Job Scout for testers only (tester code)

Short version of the six planning docs. It changes how Job Scout is delivered. It's no longer a free public download.

1. **PRD:** Job Scout is $19. Testers get it free with one shared tester code, capped at 25 uses, that expires after 30 days. The public ZIP and the public SKILL.md come down. Copy anywhere that says "free" changes to "testers get it free with a code." Firewall Files #01 ends with "Want to test my Job Scout free? Link in bio," so this page is where that link lands.
2. **TRD:** No new backend. Stripe gets a Job Scout product ($19) and a payment link with promo codes turned on. A 100%-off coupon backs the shared promotion code, with `max_redemptions` 25 and `expires_at` 30 days out. After checkout, the link sends buyers to the existing `cf-deliver` function, which already accepts `no_payment_required` sessions. `cf-deliver` gets one new `PRODUCTS` entry pointing to `jobscout/career-firewall-job-scout.zip` in the private `cf-products` bucket. The code itself never goes in this public repo: Jason sends it to testers by DM.
3. **App flow:** Reel or homepage → /job-scout/ → "Get Job Scout ($19, testers free with a code)" → Stripe checkout → tester enters the code, total $0 → `cf-deliver` page → download link (1 hour, page can be reopened for 30 days, 15 times) → same 4 setup steps as before.
4. **UI/UX:** Same page and look. The eyebrow, lead, button, fine print and the "Does it cost anything?" FAQ change. The "read SKILL.md first" FAQ is removed. The homepage card and the skills README change to match. The web-version waitlist stays.
5. **Backend schema:** No table changes. Tester checkouts land in `cf_deliveries` with `product = 'Job Scout'`, which also counts testers.
6. **Implementation plan:** Stripe objects → Jason uploads the ZIP to `cf-products/jobscout/` → add the `cf-deliver` entry and redeploy → site copy and button (PR) → remove `docs/downloads/career-firewall-job-scout.zip` and `skills/career-firewall-job-scout/` from the repo → screenshot check at 390 and 1440 px → security check → Jason approves → merge.

**Known limit:** SKILL.md has been public since PR #18 and stays in Git history. Removing it stops new downloads, but anyone who digs through history can still find it.
