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
type Product = { name: string; page: "thanks" | "ai-plan"; steps: string; subscription?: boolean };
const PRODUCTS: Record<string, Product> = {
  plink_1UVeIFRvU39RPolQHUb9Yefk: { name: "Interview Firewall", page: "thanks", steps: "Start with the START HERE guide. It walks you through setup step by step." },
  plink_1UR9xXRvU39RPolQVt1xGFUH: { name: "Layoff Survival Prompt Kit", page: "thanks", steps: "Open the PDF and start with the prompts for the day you get the notice." },
  plink_1Uj4XCRvU39RPolQ6rDSHxvH: { name: "Job Scout", page: "thanks", subscription: true, steps: `Download the ZIP, then follow the setup steps at ${SITE}job-scout/#setup (about 15 minutes on a computer).` },
  plink_1Uj7qsRvU39RPolQPjT9YoLK: { name: "Job Scout", page: "thanks", subscription: true, steps: `Download the ZIP, then follow the setup steps at ${SITE}job-scout/#setup (about 15 minutes on a computer).` },
  plink_1UZJHLRvU39RPolQJkf26VTX: { name: "Vanguard Report", page: "ai-plan", steps: "Your report opens on the page. Save it as a PDF from there so you have a copy." },
  plink_1UZJHNRvU39RPolQ3WFujQsD: { name: "Vanguard Advisory", page: "ai-plan", subscription: true, steps: "Your report opens on the page. Reply to this email to book your 60-minute strategy call." },
};
const PORTAL = "https://billing.stripe.com/p/login/3cI00ldx57fS0IM7K108g00";
const SB = Deno.env.get("SUPABASE_URL")!;
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { apikey: SR, Authorization: `Bearer ${SR}`, "Content-Type": "application/json" };
const ok = (msg: string) => new Response(msg, { status: 200 });

async function verify(raw: string, header: string, secret: string): Promise<boolean> {
  // Stripe-Signature: t=timestamp,v1=hex(HMAC_SHA256(secret, `${t}.${raw}`)). Reject anything older than 5 minutes.
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=", 2) as [string, string]));
  const t = Number(parts.t);
  const sigs = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - t) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${raw}`)));
  const want = Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
  // Constant-time compare against each v1 signature.
  return sigs.some((s) => s.length === want.length && [...s].reduce((d, c, i) => d | (c.charCodeAt(0) ^ want.charCodeAt(i)), 0) === 0);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

function email(p: Product, link: string, first: string) {
  const hi = first ? `Hi ${first},` : "Hi,";
  const keep = p.subscription
    ? "This link works while your subscription is active and always has the newest version. Manage or cancel anytime:"
    : p.page === "thanks"
      ? "This link works for 30 days. Each time you open it, you get fresh download links."
      : "Keep this email. The link opens your report on any device.";
  const button = p.page === "thanks" ? "Get your files" : "Open your report";
  const subject = p.page === "thanks" ? `Your ${p.name} files are ready` : `Your ${p.name} is ready`;
  const text = [
    hi, "", `Thanks for your order. Your ${p.name} ${p.page === "thanks" ? "files are" : "report is"} ready. ${button}:`, link, "", p.steps, "", keep, ...(p.subscription ? [PORTAL] : []), "",
    "Please don't forward this email. The link is tied to your order.",
    "Questions? Just reply to this email.", "", "The AI Career Firewall", SITE,
  ].join("\n");
  const html = `<!doctype html><html><body style="margin:0;padding:0;background:#f4f5f7">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;font-family:Arial,Helvetica,sans-serif;color:#14171f">
<tr><td style="background:#05080d;border-bottom:4px solid #f7902f;padding:18px 24px;font-weight:bold;font-size:16px;letter-spacing:.02em;color:#ffffff">THE AI CAREER <span style="color:#f7902f">FIREWALL</span></td></tr>
<tr><td style="padding:28px 24px 8px;font-size:16px;line-height:1.6">
<p style="margin:0 0 14px">${esc(hi)}</p>
<p style="margin:0 0 20px">Thanks for your order. Your <b>${esc(p.name)}</b> ${p.page === "thanks" ? "files are" : "report is"} ready.</p>
<p style="margin:0 0 24px"><a href="${esc(link)}" style="display:inline-block;background:#f7902f;color:#05080d;font-weight:bold;text-decoration:none;padding:14px 24px;border-radius:8px">${button}</a></p>
<p style="margin:0 0 14px">${esc(p.steps).replace(/https:\/\/aicareerfirewall\.com\/[A-Za-z0-9\/#-]*/g, (u) => `<a href="${u}" style="color:#b8461e">${u}</a>`)}</p>
<p style="margin:0 0 14px;color:#4a5160;font-size:14px">${esc(keep)}${p.subscription ? ` <a href="${PORTAL}" style="color:#b8461e">Subscription page</a>` : ""}</p>
<p style="margin:0 0 14px;color:#4a5160;font-size:14px">Button not working? Copy this link into your browser:<br><a href="${esc(link)}" style="color:#b8461e;word-break:break-all">${esc(link)}</a></p>
<p style="margin:0 0 24px;color:#4a5160;font-size:14px">Please don't forward this email. The link is tied to your order. Questions? Just reply.</p>
</td></tr>
<tr><td style="padding:16px 24px;border-top:1px solid #e3e5ea;font-size:12px;color:#6b7280">The AI Career Firewall, a Montanez Solutions LLC brand · <a href="${SITE}" style="color:#6b7280">aicareerfirewall.com</a> · <a href="${SITE}privacy/" style="color:#6b7280">Privacy</a></td></tr>
</table></td></tr></table></body></html>`;
  return { subject, text, html };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method", { status: 405 });
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  const resend = Deno.env.get("RESEND_API_KEY");
  if (!secret || !resend) return new Response("not configured", { status: 503 }); // Stripe retries for 3 days
  const raw = await req.text();
  if (raw.length > 200_000 || !(await verify(raw, req.headers.get("stripe-signature") ?? "", secret))) {
    return new Response("bad signature", { status: 400 });
  }
  const ev = JSON.parse(raw);
  if (ev.type !== "checkout.session.completed" && ev.type !== "checkout.session.async_payment_succeeded") return ok("ignored");
  const s = ev.data?.object ?? {};
  const id = String(s.id ?? "");
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(id)) return ok("ignored");
  if (s.status !== "complete" || (s.payment_status !== "paid" && s.payment_status !== "no_payment_required")) return ok("not paid yet");
  const p = PRODUCTS[s.payment_link];
  const to = String(s.customer_details?.email ?? "");
  if (!p || !/^[^\s@<>",]+@[^\s@<>",]+\.[^\s@<>",]+$/.test(to) || to.length > 254) return ok("not ours");

  // Claim the order. A duplicate (Stripe retry, or both events) gets 409 and stops here.
  const claim = await fetch(`${SB}/rest/v1/cf_emails`, {
    method: "POST", headers: { ...H, Prefer: "return=minimal" },
    body: JSON.stringify({ session_id: id, product: p.name, status: "sending" }),
  });
  if (claim.status === 409) return ok("already sent");
  if (!claim.ok) return new Response("db", { status: 500 });

  const link = `${SITE}${p.page}/?session_id=${id}`;
  const first = String(s.customer_details?.name ?? "").trim().split(/\s+/)[0].replace(/[^\p{L}\p{M}'-]/gu, "").slice(0, 40);
  const m = email(p, link, first);
  const sent = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${resend}`, "Content-Type": "application/json", "Idempotency-Key": `cf-email-${id}` },
    body: JSON.stringify({ from: FROM, to: [to], reply_to: REPLY_TO, subject: m.subject, html: m.html, text: m.text }),
  });
  const status = sent.ok ? "sent" : `failed ${sent.status}`;
  await fetch(`${SB}/rest/v1/cf_emails?session_id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH", headers: { ...H, Prefer: "return=minimal" },
    body: JSON.stringify({ status, sent_at: new Date().toISOString() }),
  });
  if (!sent.ok) {
    // Let Stripe retry: release the claim so the next attempt can send.
    await fetch(`${SB}/rest/v1/cf_emails?session_id=eq.${encodeURIComponent(id)}`, { method: "DELETE", headers: H });
    return new Response("send failed", { status: 502 });
  }
  return ok("sent");
});
