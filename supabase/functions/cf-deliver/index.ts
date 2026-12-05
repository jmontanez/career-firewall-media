// Career Firewall delivery gate: Stripe redirects buyers here with ?session_id={CHECKOUT_SESSION_ID}.
// We confirm the session is paid, then show a download page with links that expire after 1 hour.
// Files live in the private 'cf-products' bucket. One-time orders: page works for 30 days, up to 15 opens.
// Subscriptions: the page works while the subscription is active or trialing, so subscribers always get the latest file.
// Every page links back to the site; the download page also links to the product's setup steps.
const SITE = "https://aicareerfirewall.com/";
const PRODUCTS: Record<string, { name: string; files: string[]; next: { label: string; url: string } }> = {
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
  plink_1Uj4XCRvU39RPolQ6rDSHxvH: { name: "Job Scout", files: ["jobscout/career-firewall-job-scout.zip"], next: { label: "Job Scout setup steps", url: `${SITE}job-scout/#setup` } },
  plink_1Uj7qsRvU39RPolQPjT9YoLK: { name: "Job Scout", files: ["jobscout/career-firewall-job-scout.zip"], next: { label: "Job Scout setup steps", url: `${SITE}job-scout/#setup` } },
};
const MAX_DAYS = 30, MAX_OPENS = 15, LINK_SECONDS = 3600;
const PORTAL = "https://billing.stripe.com/p/login/3cI00ldx57fS0IM7K108g00";
const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

const page = (title: string, body: string, status = 200) =>
  new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<style>body{margin:0;background:#090d14;color:#f3f5f8;font:17px/1.6 system-ui,sans-serif}header{border-bottom:4px solid #f58c2d;background:#05080d}header div{max-width:560px;margin:0 auto;padding:0 18px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center}header a{color:#f3f5f8;text-decoration:none;font-weight:700;display:inline-flex;align-items:center;min-height:48px}header a.home{color:#f58c2d}main{max-width:560px;margin:0 auto;padding:40px 18px 48px}h1{font-size:28px;line-height:1.2}a{color:#f58c2d}ul.files{list-style:none;padding:0}ul.files li{margin:10px 0}ul.files a{display:block;background:#111824;border:1px solid #253047;border-radius:8px;padding:12px 14px;text-decoration:none;color:#f3f5f8;font-weight:600}ul.files a:hover{border-color:#f58c2d}.next{display:inline-block;margin-top:6px;background:#f58c2d;color:#090d14;font-weight:800;text-decoration:none;padding:12px 20px;border-radius:8px}.fine{color:#a3adbf;font-size:14px}</style></head>
<body><header><div><a class="home" href="${SITE}">&larr; The AI Career Firewall</a></div></header><main><h1>${title}</h1>${body}<p class="fine">Questions? Email <a href="mailto:theaicareerfirewall@gmail.com">theaicareerfirewall@gmail.com</a> with the email you paid with.</p><p class="fine"><a href="${SITE}">Back to The AI Career Firewall</a></p></main></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } },
  );

Deno.serve(async (req) => {
  const id = new URL(req.url).searchParams.get("session_id") ?? "";
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(id)) {
    return page("We couldn't find your order", "<p>This link is missing your order number.</p>", 400);
  }
  const key = Deno.env.get("STRIPE_KEY");
  if (!key) return page("Almost there", "<p>Your payment went through, but delivery isn't set up yet. Email us and we'll send your files right away.</p>", 503);
  const stripe = (path: string) => fetch(`https://api.stripe.com/v1/${path}`, { headers: { Authorization: `Bearer ${key}` } });

  const r = await stripe(`checkout/sessions/${id}`);
  if (!r.ok) return page("We couldn't find your order", "<p>Stripe didn't recognize this order number.</p>", 404);
  const s = await r.json();
  if (s.status !== "complete" || (s.payment_status !== "paid" && s.payment_status !== "no_payment_required")) {
    return page("Payment not finished yet", "<p>Stripe hasn't confirmed this payment. If you just paid, wait a few seconds and refresh this page.</p>", 402);
  }
  const prod = PRODUCTS[s.payment_link];
  if (!prod) return page("Thanks for your order", "<p>Your payment went through. Email us and we'll send your files right away.</p>");

  let subscribed = false;
  if (s.mode === "subscription" && typeof s.subscription === "string") {
    const sr = await stripe(`subscriptions/${encodeURIComponent(s.subscription)}`);
    // shortcut: if the Stripe key can't read subscriptions, the one-time 30-day rules apply instead; give the key subscription read access to lift that.
    if (sr.ok) {
      const sub = await sr.json();
      if (sub.status !== "active" && sub.status !== "trialing") {
        return page("Your subscription has ended", `<p>This download page works while your ${esc(prod.name)} subscription is active. To start again, subscribe on <a href="https://aicareerfirewall.com/job-scout/">the Job Scout page</a>. To check your billing, open the <a href="${PORTAL}">subscription page</a>.</p>`, 403);
      }
      subscribed = true;
    }
  }

  if (!subscribed && Date.now() / 1000 - s.created > MAX_DAYS * 86400) {
    return page("This download link has expired", `<p>Download links last ${MAX_DAYS} days. Email us with the email you paid with and we'll send a fresh one.</p>`, 410);
  }
  // Count opens per order.
  const got = await fetch(`${SB}/rest/v1/cf_deliveries?session_id=eq.${encodeURIComponent(id)}&select=opens`, { headers: H });
  const row = got.ok ? (await got.json())[0] : null;
  const opens = (row?.opens ?? 0) + 1;
  if (!subscribed && opens > MAX_OPENS) {
    return page("This download link has been used up", "<p>This order's download page has been opened the maximum number of times. Email us with the email you paid with and we'll send a fresh link.</p>", 429);
  }
  await fetch(`${SB}/rest/v1/cf_deliveries?on_conflict=session_id`, {
    method: "POST",
    headers: { ...H, Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ session_id: id, product: prod.name, email: s.customer_details?.email ?? null, opens, last_at: new Date().toISOString() }),
  });

  const links: string[] = [];
  for (const path of prod.files) {
    const sr = await fetch(`${SB}/storage/v1/object/sign/cf-products/${encodeURI(path)}`, { method: "POST", headers: H, body: JSON.stringify({ expiresIn: LINK_SECONDS }) });
    if (!sr.ok) continue;
    const { signedURL } = await sr.json();
    const file = path.split("/").pop()!;
    links.push(`<li><a href="${SB}/storage/v1${signedURL}&download=${encodeURIComponent(file)}">${esc(file)}</a></li>`);
  }
  if (!links.length) return page("Thanks for your order", "<p>Your payment went through, but we couldn't load your files. Email us and we'll send them right away.</p>", 500);
  const keep = subscribed
    ? `<p class="fine">Bookmark this page. While your subscription is active it always has the newest version. Manage or cancel anytime on the <a href="${PORTAL}">subscription page</a>. Please don't share this page: it's tied to your subscription.</p>`
    : `<p class="fine">Need them again later? Reopen this page within ${MAX_DAYS} days for fresh links. Please don't share this page: it's tied to your order.</p>`;
  const next = `<p><a class="next" href="${prod.next.url}">Next: ${esc(prod.next.label)} &rarr;</a></p>`;
  return page(`Your ${prod.name} is ready`,
    `<p>Download your files below. The links work for 1 hour. Save them somewhere you'll find them again.</p><ul class="files">${links.join("")}</ul>${next}${keep}`);
});
