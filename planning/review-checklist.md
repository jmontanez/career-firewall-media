# Review checklist (every website change, before a PR goes to Jason)

Three reviewers run on every change, each against its own section below. A PR is only recommended when all three pass. Each reviewer gets this file, the branch name, and a local server of `docs/`. Screenshots at iPhone 13, 320 px, 768 px and 1440 px.

## 1. User journey and navigation (a visitor using the site)

- Every page has the same site menu, the current page is marked, and the logo goes home.
- From every page you can reach every other page in one or two taps, and get back. No dead ends.
- Click every link and button on every page. Each one goes where its words say. No broken links, no 404s.
- In-page jump links land on the right section and the section heading isn't hidden under anything.
- Walk each journey end to end, on a phone:
  - New visitor: home → a product page → buy button (stop at Stripe).
  - After paying: the delivery page has a clear way back to the site and the product's setup steps.
  - Returning user: can find setup steps, the subscription page, and support email without searching.
  - Free kit and waitlist forms: success and error messages show, and what happens next is clear.
- Pages outside the main look (ai-plan, delivery page) still link back.
- Footer is the same on every page and lists every page plus legal links.

## 2. Visual design

- Spacing, alignment and vertical rhythm; no words running together; sensible line breaks in headings and buttons.
- Tap targets at least 44 px; text contrast WCAG AA; control borders 3:1.
- No sideways scroll at 320 px; no overlapping or clipped elements.
- Components look the same across pages.
- Page still reads correctly if CSS fails to load.
- Fonts and images load from the site; no flash of fallback font.
- Copy: no typos, no claims the product doesn't do, current prices.

## 3. Security (penetration test, non-destructive)

Scope: aicareerfirewall.com (GitHub Pages, repo `jmontanez/career-firewall-media`), its Supabase project `hixdlykszbcerlccvhkq` (public API with the publishable key, Edge Functions), and Stripe payment links. Owner-authorized. No denial of service, no load testing, no social engineering, no changes to production data or settings. Report, don't exploit beyond proof.

- **Secrets:** no service-role keys, Stripe secret keys, tokens or private URLs in the repo (including git history), page source or JS.
- **Database:** with only the publishable key, can anyone read, update or delete rows in any table? Row-level security on every table; anonymous users may only insert where intended, with size and rate caps.
- **Edge Functions:** each one checks its input; no function hands out signed URLs or data without a valid paid order; retired functions are inert; error messages don't leak internals; check `verify_jwt` settings.
- **Paid files:** the storage bucket is private; signed links expire; a delivery link can't be reused past its limits or guessed.
- **Payments:** prices and products are set in Stripe, not in the page; nothing in the page can change what someone pays or unlocks.
- **Browser:** Content-Security-Policy on every page with no unnecessary `unsafe-inline`; no inline scripts without a hash; forms can't be used for script injection (XSS) or to send email to arbitrary people; no open redirects; external links use `rel="noopener"` where needed.
- **Third-party code:** no scripts from other sites; pinned versions where any exist.
- **Abuse:** forms and endpoints have caps so bots can't flood the database or run up costs.
- **Headers and hosting:** HTTPS everywhere, no mixed content; note what GitHub Pages can't set (for example security headers) and the workaround.

Each finding: severity (critical, high, medium, low), how it was shown, and the exact fix.
