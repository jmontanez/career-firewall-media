// Career Firewall delivery gate: Stripe redirects buyers here with ?session_id={CHECKOUT_SESSION_ID}.
// We confirm the session is paid, then show a download page with links that expire after 1 hour.
// Files live in the private 'cf-products' bucket. One-time orders: page works for 30 days, up to 15 opens.
// Subscriptions: the page works while the subscription is active or trialing, so subscribers always get the latest file.
// The buyer-facing page lives at aicareerfirewall.com/thanks/: Supabase serves HTML from *.supabase.co as plain
// text (anti-phishing), so a browser visit here is redirected there, and that page calls back with ?format=json.
// JSON replies are plain data (no HTML); the thanks page builds the page with textContent.
const SITE = "https://aicareerfirewall.com/";
const THANKS = `${SITE}thanks/`;
const CORS = { "Access-Control-Allow-Origin": "https://aicareerfirewall.com", "Vary": "Origin" };
const PRODUCTS: Record<string, { name: string; files: string[]; next: { label: string; url: string }; tester?: boolean }> = {
  plink_1UVeIFRvU39RPolQHUb9Yefk: { name: "Interview Firewall", files: [
    "interview/Interview Firewall - START HERE guide.pdf",
    "interview/Interview Firewall - START HERE guide.docx",
    "interview/interview-firewall-coach.zip",
    "interview/BONUS - Layoff Survival Prompt Kit.pdf",
    "interview/BONUS - Layoff Survival Prompt Kit.docx",
  ], next: { label: "Interview Firewall page", url: `${SITE}interview/` } },
  plink_1UR9xXRvU39RPolQVt1xGFUH: { name: "Layoff Survival Prompt Kit", files: [
    "kit/Layoff Survival Prompt Kit.pdf",
    "kit/Layoff Survival Prompt Kit.docx",
  ], next: { label: "free layoff money tools", url: `${SITE}layoff-money/` } },
  plink_1Uj4XCRvU39RPolQ6rDSHxvH: { name: "Job Scout", files: ["jobscout/career-firewall-job-scout.zip"], next: { label: "Setup steps", url: `${SITE}job-scout/#setup` } },
  plink_1Uj7qsRvU39RPolQPjT9YoLK: { name: "Job Scout", files: ["jobscout/career-firewall-job-scout.zip"], next: { label: "Setup steps", url: `${SITE}job-scout/#setup` } },
  // Private tester link: 90-day free trial, no card, cancels itself when the trial ends. Capped at 25 checkouts in Stripe.
  plink_1UjBb7RvU39RPolQ7LZvEjd0: { name: "Job Scout", tester: true, files: ["jobscout/career-firewall-job-scout.zip"], next: { label: "Setup steps", url: `${SITE}job-scout/#setup` } },
};
const MAX_DAYS = 30, MAX_OPENS = 15, LINK_SECONDS = 3600;
const PORTAL = "https://billing.stripe.com/p/login/3cI00ldx57fS0IM7K108g00";
const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };


type Link = { label: string; url: string };
type Reply = { title: string; message: string; links?: Link[]; files?: Link[]; next?: Link; note?: string; noteLinks?: Link[] };
const json = (status: number, r: Reply) =>
  new Response(JSON.stringify({ ok: status < 300, ...r }), { status, headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
const SUPPORT = "Email theaicareerfirewall@gmail.com with the email you paid with";

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const id = url.searchParams.get("session_id") ?? "";
  const asJson = url.searchParams.get("format") === "json";
  // A browser visit (Stripe's redirect) goes to the page on our own site, which calls back with format=json.
  if (!asJson) {
    const to = /^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(id) ? `${THANKS}?session_id=${id}` : THANKS;
    return new Response(null, { status: 303, headers: { Location: to, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
  }
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(id)) {
    return json(400, { title: "We couldn't find your order", message: `This link is missing your order number. ${SUPPORT} and we'll send your files.` });
  }
  const key = Deno.env.get("STRIPE_KEY");
  if (!key) return json(503, { title: "Almost there", message: `Your payment went through, but delivery isn't set up yet. ${SUPPORT} and we'll send your files right away.` });
  const stripe = (path: string) => fetch(`https://api.stripe.com/v1/${path}`, { headers: { Authorization: `Bearer ${key}` } });

  const r = await stripe(`checkout/sessions/${id}`);
  if (!r.ok) return json(404, { title: "We couldn't find your order", message: `Stripe didn't recognize this order number. ${SUPPORT} and we'll sort it out.` });
  const s = await r.json();
  if (s.status !== "complete" || (s.payment_status !== "paid" && s.payment_status !== "no_payment_required")) {
    return json(402, { title: "Payment not finished yet", message: "Stripe hasn't confirmed this payment. If you just paid, wait a few seconds and refresh this page." });
  }
  const prod = PRODUCTS[s.payment_link];
  if (!prod) return json(200, { title: "Thanks for your order", message: `Your payment went through. ${SUPPORT} and we'll send your files right away.` });

  let subscribed = false;
  if (s.mode === "subscription" && typeof s.subscription === "string") {
    const sr = await stripe(`subscriptions/${encodeURIComponent(s.subscription)}`);
    // shortcut: if the Stripe key can't read subscriptions, the one-time 30-day rules apply instead; give the key subscription read access to lift that.
    if (sr.ok) {
      const sub = await sr.json();
      if (sub.status !== "active" && sub.status !== "trialing") {
        if (prod.tester) return json(403, { title: "Your free tester access has ended", message: "Thanks for testing Job Scout. To keep using it, subscribe for $19 a month on the Job Scout page.", links: [{ label: "Job Scout page", url: `${SITE}job-scout/` }] });
        return json(403, { title: "Your subscription has ended", message: `This download page works while your ${prod.name} subscription is active. To start again, subscribe on the Job Scout page. To check your billing, open the subscription page.`, links: [{ label: "Job Scout page", url: `${SITE}job-scout/` }, { label: "Subscription page", url: PORTAL }] });
      }
      subscribed = true;
    }
  }

  if (!subscribed && Date.now() / 1000 - s.created > MAX_DAYS * 86400) {
    return json(410, { title: "This download link has expired", message: `Download links last ${MAX_DAYS} days. ${SUPPORT} and we'll send a fresh one.` });
  }
  // Count opens per order.
  const got = await fetch(`${SB}/rest/v1/cf_deliveries?session_id=eq.${encodeURIComponent(id)}&select=opens`, { headers: H });
  const row = got.ok ? (await got.json())[0] : null;
  const opens = (row?.opens ?? 0) + 1;
  if (!subscribed && opens > MAX_OPENS) {
    return json(429, { title: "This download link has been used up", message: `This order's download page has been opened the maximum number of times. ${SUPPORT} and we'll send a fresh link.` });
  }
  await fetch(`${SB}/rest/v1/cf_deliveries?on_conflict=session_id`, {
    method: "POST",
    headers: { ...H, Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ session_id: id, product: prod.name, email: s.customer_details?.email ?? null, opens, last_at: new Date().toISOString() }),
  });

  const files: Link[] = [];
  for (const path of prod.files) {
    const sr = await fetch(`${SB}/storage/v1/object/sign/cf-products/${encodeURI(path)}`, { method: "POST", headers: H, body: JSON.stringify({ expiresIn: LINK_SECONDS }) });
    if (!sr.ok) continue;
    const { signedURL } = await sr.json();
    const file = path.split("/").pop()!;
    files.push({ label: file, url: `${SB}/storage/v1${signedURL}&download=${encodeURIComponent(file)}` });
  }
  if (!files.length) return json(500, { title: "Thanks for your order", message: `Your payment went through, but we couldn't load your files. ${SUPPORT} and we'll send them right away.` });
  const tester = subscribed && prod.tester === true;
  const note = tester
    ? "Bookmark this page. Your free tester access lasts 3 months and ends on its own. No card is on file, so you'll never be charged. To keep using it after that, subscribe on the Job Scout page. Until then this page always has the newest version. Please don't share this page: it's tied to your tester access."
    : subscribed
    ? "Bookmark this page. While your subscription is active it always has the newest version. Manage or cancel anytime on the subscription page. Please don't share this page: it's tied to your subscription."
    : `Need them again later? Reopen this page within ${MAX_DAYS} days for fresh links. Please don't share this page: it's tied to your order.`;
  return json(200, { title: `Your ${prod.name} is ready`, message: "Download your files below. The links work for 1 hour. Save them somewhere you'll find them again.",
    files, next: prod.next, note, noteLinks: subscribed && !tester ? [{ label: "Subscription page", url: PORTAL }] : [] });
});
