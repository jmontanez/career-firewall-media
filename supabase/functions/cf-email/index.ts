// Career Firewall delivery email. Stripe calls this webhook on checkout.session.completed (and
// checkout.session.async_payment_succeeded). We verify Stripe's signature, check the order is paid and is one of
// our products, then send ONE email through Resend from downloads@aicareerfirewall.com. The email links to the
// buyer's page on our own site (aicareerfirewall.com/thanks/ or /ai-plan/), never to Supabase: that page makes
// fresh 1-hour download links each time it opens, so the email link keeps working within the product's limits.
// Secrets: STRIPE_WEBHOOK_SECRET (whsec_..., from the Stripe webhook endpoint), RESEND_API_KEY.
// One email per order: the cf_emails table's primary key on session_id stops repeats when Stripe retries.
const SITE = "https://aicareerfirewall.com/";
const FROM = "The AI Career Firewall <downloads@aicareerfirewall.com>";
const REPLY_TO = "theaicareerfirewall@gmail.com";
type Product = { name: string; page: "thanks" | "ai-plan"; steps: string; keep: string; portal?: boolean; subject?: string; intro?: string };
const ONE_TIME = "This link works for 30 days from your purchase and opens up to 15 times. Each time you get fresh download links, so save your files once you have them.";
const JOB_SCOUT_STEPS = `Download the ZIP, then follow the setup steps at ${SITE}job-scout/#setup (about 15 minutes on a computer).`;
const JOB_SCOUT_KEEP = "This link works while your subscription is active and always has the newest version. Manage or cancel anytime on the subscription page.";
const REPORT_KEEP = "Keep this email. The link opens your report on any device. If it asks for your answers, enter them once and it will remember them.";
const PRODUCTS: Record<string, Product> = {
  plink_1UVeIFRvU39RPolQHUb9Yefk: { name: "Interview Firewall", page: "thanks", keep: ONE_TIME, steps: "Start with the START HERE guide. It walks you through setup step by step." },
  plink_1UR9xXRvU39RPolQVt1xGFUH: { name: "Layoff Survival Prompt Kit", page: "thanks", keep: ONE_TIME, steps: "Open the PDF and start with the prompts for the day you get the notice." },
  plink_1Uj4XCRvU39RPolQ6rDSHxvH: { name: "Job Scout", page: "thanks", keep: JOB_SCOUT_KEEP, portal: true, steps: JOB_SCOUT_STEPS },
  plink_1Uj7qsRvU39RPolQPjT9YoLK: { name: "Job Scout", page: "thanks", keep: JOB_SCOUT_KEEP, portal: true, steps: JOB_SCOUT_STEPS },
  // Private tester link: 90-day free trial, no card, cancels itself at the end. No subscription page to manage.
  plink_1UjBb7RvU39RPolQ7LZvEjd0: { name: "Job Scout", page: "thanks", steps: JOB_SCOUT_STEPS, intro: "Welcome to the Job Scout test.",
    subject: "Welcome to the Job Scout test: your files are ready",
    keep: "Your free tester access lasts 3 months and ends on its own. No card is on file, so you'll never be charged. Until then this link always has the newest version. To keep using Job Scout after that, subscribe on the Job Scout page." },
  plink_1UZJHLRvU39RPolQJkf26VTX: { name: "Vanguard Report", page: "ai-plan", keep: REPORT_KEEP, steps: "Your report opens on the page. Save it as a PDF from there so you have a copy." },
  plink_1UZJHNRvU39RPolQ3WFujQsD: { name: "Vanguard Advisory", page: "ai-plan", portal: true, subject: "Welcome to Vanguard Advisory: your report is ready",
    steps: "Your plan includes a 60-minute strategy call, a team pulse survey and a quarterly re-score. Reply to this email to book your call.",
    keep: `${REPORT_KEEP} Renews every 3 months until you cancel. Cancel anytime by replying to this email or on the subscription page.` },
};
const PORTAL = "https://billing.stripe.com/p/login/3cI00ldx57fS0IM7K108g00";
const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const ok = (msg: string) => new Response(msg, { status: 200 });

async function verify(raw: string, header: string, secret: string): Promise<boolean> {
  // Stripe-Signature: t=timestamp,v1=hex(HMAC_SHA256(secret, `${t}.${raw}`)). Reject anything older than 5 minutes.
  const items = header.split(",").map((p) => p.trim());
  const t = items.find((p) => p.startsWith("t="))?.slice(2) ?? "";
  const sigs = items.filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!/^\d{1,12}$/.test(t) || !sigs.length || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${raw}`)));
  const want = Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
  // Constant-time compare against each v1 signature.
  return sigs.some((s) => s.length === want.length && [...s].reduce((d, c, i) => d | (c.charCodeAt(0) ^ want.charCodeAt(i)), 0) === 0);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function email(p: Product, link: string, first: string) {
  const hi = first ? `Hi ${first},` : "Hi,";
  const tie = p.intro ? "tester access" : "order";
  const what = p.page === "thanks" ? "files are" : p.name.endsWith("Report") ? "is" : "report is";
  const button = p.page === "thanks" ? "Get your files" : "Open your report";
  const subject = p.subject ?? (p.page === "thanks" ? `Your ${p.name} files are ready` : `Your ${p.name} is ready`);
  const preheader = p.page === "thanks" ? "Your download link is inside. Save your files once you have them." : "Your report link is inside. Keep this email to open it again.";
  const text = [
    hi, "", `${p.intro ?? "Thanks for your order."} Your ${p.name} ${what} ready. ${button}:`, link, "", p.steps, "", p.keep, ...(p.portal ? [`Subscription page: ${PORTAL}`] : []), "",
    `Please don't forward this email. The link is tied to your ${tie}.`,
    "Questions? Just reply to this email.", "", "The AI Career Firewall", SITE,
  ].join("\n");
  const rich = (t: string) => esc(t).replace(/60-minute/g, "60&#8209;minute")
    .replace(/https:\/\/aicareerfirewall\.com\/[A-Za-z0-9\/#-]*/g, (u) => `<a href="${u}" style="color:#b8461e">${u}</a>`);
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:#f4f5f7">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f4f5f7">${esc(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#14171f">
<tr><td style="background:#05080d;border-bottom:4px solid #f7902f;padding:18px 24px;font-weight:bold;font-size:16px;letter-spacing:.02em;color:#ffffff">THE AI CAREER <span style="color:#f7902f">FIREWALL</span></td></tr>
<tr><td style="padding:28px 24px 8px;font-size:16px;line-height:1.6">
<p style="margin:0 0 14px">${esc(hi)}</p>
<p style="margin:0 0 20px">${esc(p.intro ?? "Thanks for your order.")} Your <b>${esc(p.name)}</b> ${what} ready.</p>
<p style="margin:0 0 24px"><a href="${esc(link)}" style="display:inline-block;background:#f7902f;color:#05080d;font-weight:bold;text-decoration:none;padding:14px 24px;border-radius:8px">${button}</a></p>
<p style="margin:0 0 14px">${rich(p.steps).replace(/the setup steps at <a href="([^"]+)"[^>]*>[^<]+<\/a>/, 'the <a href="$1" style="color:#b8461e">Job Scout setup steps</a>')}</p>
<p style="margin:0 0 14px;color:#4a5160;font-size:14px">${p.portal ? rich(p.keep).replace("the subscription page", `<a href="${PORTAL}" style="color:#b8461e">the subscription page</a>`) : rich(p.keep)}</p>
<p style="margin:0 0 14px;color:#4a5160;font-size:14px">Button not working? Copy this link into your browser:<br><a href="${esc(link)}" style="color:#b8461e;word-break:break-all">${esc(link)}</a></p>
<p style="margin:0 0 24px;color:#4a5160;font-size:14px">Please don't forward this email. The link is tied to your ${tie}. Questions? Just reply.</p>
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid #e3e5ea;font-size:12px;color:#6b7280">The AI Career Firewall, a Montanez Solutions LLC brand · <a href="${SITE}" style="color:#6b7280">aicareerfirewall.com</a> · <a href="${SITE}privacy/" style="color:#6b7280">Privacy</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}

const row = (id: string) => `${SB}/rest/v1/cf_emails?session_id=eq.${encodeURIComponent(id)}`;
const STALE_MS = 5 * 60 * 1000;

// Claim the order so only one email goes out. Returns true if this request should send.
async function claim(id: string, product: string): Promise<boolean | "busy"> {
  const ins = await fetch(`${SB}/rest/v1/cf_emails`, {
    method: "POST", headers: { ...H, Prefer: "return=minimal" },
    body: JSON.stringify({ session_id: id, product, status: "sending" }),
  });
  if (ins.ok) return true;
  if (ins.status !== 409) throw new Error(`claim insert ${ins.status}`);
  const got = await fetch(`${row(id)}&select=status,created_at`, { headers: H });
  const r = got.ok ? (await got.json())[0] : null;
  if (!r || r.status !== "sending") return false; // already sent, or failed for good
  // Someone else is sending. If that attempt died more than 5 minutes ago, take it over.
  const cutoff = new Date(Date.now() - STALE_MS).toISOString();
  const take = await fetch(`${row(id)}&status=eq.sending&created_at=lt.${encodeURIComponent(cutoff)}`, {
    method: "PATCH", headers: { ...H, Prefer: "return=representation" },
    body: JSON.stringify({ created_at: new Date().toISOString() }),
  });
  const taken = take.ok ? await take.json() : [];
  return taken.length ? true : "busy";
}
const release = (id: string) => fetch(`${row(id)}&status=eq.sending`, { method: "DELETE", headers: H });
const mark = (id: string, status: string) => fetch(row(id), {
  method: "PATCH", headers: { ...H, Prefer: "return=minimal" },
  body: JSON.stringify({ status, sent_at: new Date().toISOString() }),
});

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  const resend = Deno.env.get("RESEND_API_KEY");
  if (!secret || !resend) return new Response("not configured", { status: 503 }); // Stripe retries for 3 days
  const raw = await req.text();
  if (raw.length > 200_000 || !(await verify(raw, req.headers.get("stripe-signature") ?? "", secret))) {
    return new Response("bad signature", { status: 400 });
  }
  let ev: any;
  try { ev = JSON.parse(raw); } catch { return ok("ignored"); }
  if (ev?.type !== "checkout.session.completed" && ev?.type !== "checkout.session.async_payment_succeeded") return ok("ignored");
  const s = ev?.data?.object ?? {};
  const id = String(s.id ?? "");
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(id)) return ok("ignored");
  if (s.status !== "complete" || (s.payment_status !== "paid" && s.payment_status !== "no_payment_required")) return ok("not paid yet");
  const p = typeof s.payment_link === "string" && Object.hasOwn(PRODUCTS, s.payment_link) ? PRODUCTS[s.payment_link] : undefined;
  const to = String(s.customer_details?.email ?? "");
  if (!p || !/^[^\s@<>",;]+@[^\s@<>",;]+\.[^\s@<>",;]+$/.test(to) || to.length > 254) return ok("not ours");

  let c: boolean | "busy";
  try { c = await claim(id, p.name); } catch (e) { console.error("cf-email claim", id.slice(0, 16), String(e)); return new Response("db", { status: 500 }); }
  if (c === false) return ok("already handled");
  if (c === "busy") return new Response("in progress", { status: 409 }); // Stripe retries; by then it's sent or stale

  const link = `${SITE}${p.page}/?session_id=${id}`;
  const first = String(s.customer_details?.name ?? "").trim().split(/\s+/)[0].replace(/[^\p{L}\p{M}'-]/gu, "").slice(0, 40);
  const m = email(p, link, first);
  let sent: Response;
  try {
    sent = await fetch("https://api.resend.com/emails", {
      method: "POST", signal: AbortSignal.timeout(10_000),
      headers: { Authorization: `Bearer ${resend}`, "Content-Type": "application/json", "Idempotency-Key": `cf-email-${id}` },
      body: JSON.stringify({ from: FROM, to: [to], reply_to: REPLY_TO, subject: m.subject, html: m.html, text: m.text }),
    });
  } catch (e) {
    console.error("cf-email resend unreachable", id.slice(0, 16), String(e));
    await release(id); // let Stripe's retry send it
    return new Response("send failed", { status: 502 });
  }
  if (sent.ok) { await mark(id, "sent"); return ok("sent"); }
  // Log only Resend's error name: its message can echo the buyer's address, and the full order id opens the download page.
  const name = await sent.json().then((j) => String(j?.name ?? "").slice(0, 60)).catch(() => "");
  console.error("cf-email resend error", id.slice(0, 16), sent.status, name);
  if (sent.status === 401 || sent.status === 403 || sent.status === 429 || sent.status >= 500) { await release(id); return new Response("send failed", { status: 502 }); }
  // Other 4xx won't succeed on retry (bad address, bad request). 401/403 (key or domain problem) are retried above so a fix lets Stripe resend: record it and stop Stripe retrying.
  await mark(id, `failed ${sent.status}`);
  return ok("failed, recorded");
});
