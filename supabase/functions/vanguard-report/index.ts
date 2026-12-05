// @ts-nocheck
// Vanguard Check paid report. Stripe redirects buyers to aicareerfirewall.com/ai-plan/?session_id=...;
// the page POSTs {session_id, ans, about} here. We confirm the Checkout session is paid and came from a
// Vanguard payment link, bind the buyer's answers to that session on first use, then return the report.
// The report content lives only here, never on the public page.
// Source of truth: this file in jmontanez/career-firewall-media (supabase/functions/vanguard-report).
const LINKS = {
  plink_1UZJHLRvU39RPolQJkf26VTX: "report",   // Vanguard Report $49
  plink_1UZJHNRvU39RPolQ3WFujQsD: "advisory", // Vanguard Advisory $299/quarter
};
const ORIGINS = ["https://aicareerfirewall.com", "https://www.aicareerfirewall.com"];
const SB = Deno.env.get("SUPABASE_URL") + "/rest/v1/vanguard_purchases";
const DRAFTS = Deno.env.get("SUPABASE_URL") + "/rest/v1/vanguard_drafts";
const SR = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const sbh = { apikey: SR, Authorization: "Bearer " + SR, "Content-Type": "application/json" };

const P={
 tech:{name:"Tech & data",color:"#d4572a"},
 road:{name:"AI roadmap",color:"#1f6f5c"},
 risk:{name:"Responsible AI",color:"#c99a1c"},
 culture:{name:"Adoption culture",color:"#4b5bd6"}
};
const IND={
 "Professional services":["AI first drafts of proposals and client reports from your own templates","Meeting notes turned into client follow-up emails automatically","Q&A assistant over your past projects and know-how"],
 "Retail & e-commerce":["AI-written product descriptions and SEO pages","24/7 assistant for order, return and shipping questions","Demand forecasting from your sales history"],
 "Healthcare":["Appointment reminders and intake-form summaries (no clinical decisions; use HIPAA-eligible tools)","Billing and prior-authorization paperwork drafts","Patient FAQ assistant, reviewed by staff"],
 "Construction & trades":["Faster quotes and estimates from job photos and notes","Automated scheduling and customer status updates","Safety and compliance document drafts"],
 "Manufacturing":["Predictive maintenance alerts from machine data","Quality reports and defect-trend summaries","Supplier and tariff-exposure monitoring"],
 "Financial services":["Client report and meeting-prep drafts","Document intake and data extraction","Monitoring client communications for compliance"],
 "Hospitality":["Review responses and guest messaging","Menu or rate suggestions from demand patterns","Staff scheduling from forecast traffic"],
 "Real estate":["Listing descriptions and marketing from photos","Lead follow-up and nurture sequences","Market comparison summaries for clients"],
 "Nonprofit":["Grant application first drafts","Personalized donor thank-yous and updates at scale","Impact reports from program data"],
 "Other":["Triage of customer emails and inquiries","First drafts of recurring documents","Weekly reporting from your business data"]
};
const Q=[
 {p:"tech",q:"Where does your core business data live?",o:["Spreadsheets and inboxes","A few apps that don't talk to each other","Mostly connected systems, some manual exports","One integrated stack with clean, accessible data"],
  low:"Your data is scattered across spreadsheets, inboxes or disconnected apps, so any AI tool will only ever see fragments of your business.",
  mid:"Most systems connect, but manual exports still sit between your data and any AI tool.",
  high:"Your data is integrated and accessible, which is the biggest technical prerequisite for AI that pays off.",
  fix:"Choose one system of record for customers and sales, and retire the side spreadsheets that duplicate it."},
 {p:"tech",q:"Can you plug an AI tool into your customer or sales data today?",o:["No idea how","Only by copy-pasting","Yes, for one or two systems","Yes, through APIs or connectors we already use"],
  low:"AI can only reach your data by copy-paste. That limits it to one-off tasks and pushes data into personal tools.",
  mid:"Some systems are connected. Extend that to the ones that drive revenue.",
  high:"Your AI tools can reach live business data, so you can automate whole workflows instead of single tasks.",
  fix:"Connect your CRM or main business app to your AI workspace with its built-in connector or an automation tool."},
 {p:"tech",q:"How do you handle AI tool access and accounts?",o:["Everyone uses personal free accounts","A few paid seats, no oversight","Company accounts for most tools","Managed company accounts with data controls"],
  low:"Staff use personal or unmanaged AI accounts. You can't see what business data is being shared, or where it goes.",
  mid:"Company accounts exist. Add admin controls and turn off training on your data.",
  high:"Managed accounts with data controls give you visibility and protect client data.",
  fix:"Move everyone to company-managed AI accounts with training on your data turned off and admin visibility on."},
 {p:"road",q:"Do you have a written plan for where AI fits in the business?",o:["No","Ideas in someone's head","A list of pilots","A prioritized roadmap tied to revenue or cost goals"],
  low:"There's no written AI plan. PwC names a clear roadmap as one of the foundations behind companies that profit from AI.",
  mid:"You have pilots, but no ranking by business value, so effort spreads thin.",
  high:"A prioritized roadmap tied to financial goals puts you in step with PwC's vanguard.",
  fix:"Write a one-page AI roadmap: three use cases, each with an owner, a metric and a 90-day target."},
 {p:"road",q:"Where are you using AI right now?",o:["Nowhere yet","Individual tasks like writing emails","Inside one business process (support, marketing…)","In the product or service customers pay for"],
  low:"AI use is limited to individual tasks, or none. That saves minutes, not money.",
  mid:"AI sits inside one process. Vanguard firms go further: 44% put AI into products and services, vs 17% of other companies.",
  high:"You use AI in what customers pay for, the move PwC most associates with its vanguard.",
  fix:"Pick one way AI improves what customers buy (faster delivery, more personal service, a new offer) and pilot it."},
 {p:"road",q:"How do you measure whether AI is paying off?",o:["We don't","Gut feel","We track time saved","We track revenue and cost impact per use case"],
  low:"Without measurement you can't tell a winning pilot from a costly one. That's how 56% of companies end up with no measurable gain.",
  mid:"Time saved is a start, but it doesn't reach the P&L until it's tied to revenue or cost.",
  high:"You track financial impact per use case, so you can double down on what works.",
  fix:"For each use case, track one revenue or cost number monthly, not just hours saved."},
 {p:"risk",q:"Do you have a policy on what staff can put into AI tools?",o:["No","An informal 'be careful'","A written policy","A policy plus training and enforcement"],
  low:"Without a written policy, staff are guessing what's safe to paste into AI tools.",
  mid:"A policy exists, but without training and enforcement it won't change behavior.",
  high:"Policy, training and enforcement together form the governance PwC links to stronger AI returns.",
  fix:"Adopt the Responsible AI Policy in this report, walk the team through it in 30 minutes, and get sign-off."},
 {p:"risk",q:"Who checks AI output before it reaches customers?",o:["Nobody specifically","Whoever made it, sometimes","A defined review step for key outputs","Review steps plus logging and spot audits"],
  low:"AI output reaches customers without a defined check, which is a trust and liability risk.",
  mid:"Key outputs are reviewed. Add logging so you can trace problems.",
  high:"Review, logging and audits protect customer trust as you scale AI.",
  fix:"Decide which outputs need human review (anything customer-facing, legal or financial) and who signs off."},
 {p:"risk",q:"How prepared are you for AI-related security threats (phishing, data leaks)?",o:["Not at all","Basic antivirus and passwords","MFA and staff awareness training","Formal security program that covers AI risks"],
  low:"Your defenses are basic. PwC found 31% of CEOs now see high exposure to cyber losses, up from 24% a year earlier.",
  mid:"MFA and training cover the basics. Add AI-specific scenarios and a response plan.",
  high:"A formal program that covers AI risks puts you ahead of most peers.",
  fix:"Turn on MFA everywhere, run an AI-phishing awareness session, and write a one-page incident plan."},
 {p:"culture",q:"How often does your team use generative AI?",o:["Rarely or never","A few people, occasionally","Most people weekly","Most people daily"],
  low:"AI use is rare. Worldwide only 14% of workers use generative AI daily, and the companies seeing returns are closing that gap.",
  mid:"Weekly use is good. Daily habits are where gains compound.",
  high:"Daily use across the team puts you well ahead of the 14% global norm.",
  fix:"Give each role two ready-made prompts or workflows for its most repetitive weekly task."},
 {p:"culture",q:"How does your team feel about AI changing their work?",o:["Worried or resistant","Mixed, mostly unspoken","Curious, some champions","Openly experimenting, wins are shared"],
  low:"Your team is worried or quiet about AI. PwC found more than a quarter of employees worry about AI's impact on their work, and that silence stalls adoption.",
  mid:"There's curiosity. Make wins visible so it spreads.",
  high:"Open experimentation and shared wins are the culture PwC's vanguard builds on purpose.",
  fix:"Name two AI champions and run a 20-minute weekly show-and-tell of what worked."},
 {p:"culture",q:"What happens to an AI experiment that isn't working?",o:["We never start them","They drag on quietly","We stop them eventually","We have a set checkpoint to kill or scale"],
  low:"Experiments either never start or drag on. PwC warns this kind of 'innovation theatre' burns budget without results.",
  mid:"You stop failures eventually. A fixed checkpoint frees budget sooner.",
  high:"Clear kill-or-scale checkpoints keep money flowing to what works.",
  fix:"Put a 30-day checkpoint on every experiment: scale it, fix it, or stop it."}
];
const ACT={
 tech:["List every system holding customer, sales and operations data, and name one system of record.","Move all staff onto company-managed AI accounts with data controls on.","Connect your system of record to your AI workspace (native connector, Zapier or Make).","Clean up the three data fields AI needs most (for example customer status, deal value, product)."],
 road:["Draft a one-page AI roadmap: three use cases, each with an owner, a metric and a 90-day target.","Launch use case #1: {UC0}.","Start a monthly 30-minute AI review where each use case reports its number.","Pilot one AI improvement inside what customers pay for: {UC1}."],
 risk:["Adopt and sign the Responsible AI Policy in this report.","Turn on MFA for every account and run a 30-minute AI-phishing session.","Set human-review rules for customer-facing, legal and financial AI output.","Write a one-page AI incident plan: who to call, what to switch off, who to notify."],
 culture:["Name two AI champions and start a weekly 20-minute show-and-tell.","Give each role two ready-made prompts for its most repetitive task.","Run the Team Pulse Survey in this report to set a baseline.","Set 30-day kill-or-scale checkpoints on every experiment."]
};
const TOOLS={
 tech:["**AI workspace with admin controls:** ChatGPT Business or Enterprise, Claude Team or Enterprise, Microsoft 365 Copilot, Gemini for Google Workspace","**Connecting apps and automating workflows:** Zapier, Make, n8n","**One system of record:** HubSpot, Salesforce, Airtable, or the CRM already built into your industry software"],
 road:["**Tracking your use cases:** Notion, Asana, Trello, or one shared spreadsheet","**Measuring payback:** a Google Sheets or Excel tracker (use the KPI section of this report), then Looker Studio or Power BI as you grow"],
 risk:["**Passwords and MFA:** 1Password, Bitwarden, Microsoft or Google Authenticator","**Phishing awareness training:** KnowBe4, Hoxhunt, or your email provider's built-in training","**Device management:** Microsoft Intune, Jamf (for Apple devices)"],
 culture:["**A shared prompt library:** one Notion or Google Docs page, Custom GPTs, or Claude Projects","**Free and low-cost training:** Google AI Essentials, LinkedIn Learning, and the AI vendors' own academies"]
};
const SURVEY=["I know which AI tools I'm allowed to use at work.","I know what information I must never put into an AI tool.","I use AI at least weekly to do my job.","AI has saved me meaningful time in the last month.","I know who to ask when I have an AI question.","I feel AI will make my job better, not threaten it.","I've seen a colleague share an AI win in the last month.","I know what to do if I suspect an AI-related mistake or security issue."];
const KPI={
 tech:["Share of staff on managed AI accounts (target: 100%)","Key systems connected to your AI tools (target: your top 2)"],
 road:["Use cases live with an owner and a metric (target: 3)","Monthly revenue added or cost saved from AI (target: set per use case)"],
 risk:["Staff who signed the AI policy (target: 100%)","Accounts with MFA enabled (target: 100%)"],
 culture:["Staff using AI weekly (target: 75%+)","Team Pulse Survey average score (target: up 0.5 points per quarter)"]
};


let ans, about, res;
function compute(){
 const s={};Object.keys(P).forEach(k=>s[k]=[]);
 Q.forEach((q,k)=>s[q.p].push(ans[k]));
 const pct={};Object.keys(s).forEach(k=>pct[k]=Math.round(s[k].reduce((a,b)=>a+b,0)/(s[k].length*3)*100));
 const total=Math.round(Object.values(pct).reduce((a,b)=>a+b,0)/4);
 const order=Object.keys(pct).sort((a,b)=>pct[a]-pct[b]);
 let tier,desc;
 if(total>=80){tier="AI Vanguard";desc="You look like the 12% of companies PwC found getting both revenue and cost gains from AI. Now scale what works."}
 else if(total>=55){tier="Builder";desc="You have real foundations, but gaps are capping your returns. Close the weakest pillar first."}
 else if(total>=30){tier="Experimenter";desc="Like most companies, you're trying AI without the foundations that make it pay. That's fixable in a quarter."}
 else{tier="Starting line";desc="You're early, which also means no bad habits to undo. Start with the plan below."}
 return {pct,total,order,tier,desc,date:new Date().toISOString().slice(0,10)};
}
function fill(s){const uc=IND[about.ind]||IND.Other;return s.replace("{UC0}",uc[0]).replace("{UC1}",uc[1])}
function buildReport(){
 const r=res,a=about,L=[];
 const uc=IND[a.ind]||IND.Other;
 const strongest=r.order[3],weakest=r.order[0];
 L.push("# Vanguard Report: "+a.co);
 L.push("AI readiness assessment · "+a.ind+" · team of "+a.size+" · "+r.date);
 L.push("> **Score: "+r.total+"/100. Tier: "+r.tier+".** "+r.desc);
 L.push("## 1. Executive summary");
 L.push(a.co+" scored **"+r.total+" out of 100** across the four foundations PwC's 2026 Global CEO Survey links to companies that get real financial returns from AI. Your strongest foundation is **"+P[strongest].name+"** ("+r.pct[strongest]+"). Your biggest gap is **"+P[weakest].name+"** ("+r.pct[weakest]+"), and closing it is the fastest way to raise your returns.");
 L.push("### Your three priorities for the next 90 days");
 L.push("1. "+fill(ACT[weakest][0])+"\n2. "+fill(ACT[weakest][1])+"\n3. "+fill(ACT[r.order[1]][0]));
 L.push("### Scores by foundation");
 L.push(Object.keys(P).map(k=>"- **"+P[k].name+":** "+r.pct[k]+"/100 "+bar(r.pct[k])).join("\n"));

 L.push("## 2. How you compare");
 L.push("PwC surveyed 4,454 CEOs in 95 countries (published January 2026). Key benchmarks:");
 L.push(["- **56%** of companies saw neither higher revenue nor lower costs from AI in the past year. Only **12%** saw both. PwC calls that group the AI vanguard.","- Vanguard companies build four foundations: a technology environment that supports AI, a clear AI roadmap, formal responsible-AI and risk processes, and a culture that supports adoption. Those are the four pillars scored in this report.","- **44%** of vanguard companies have put AI into their products and services, vs **17%** of other companies.","- Only **14%** of workers use generative AI daily, and more than a quarter worry about its impact on their jobs.","- **31%** of CEOs say their company is highly exposed to cyber losses, up from 24% a year earlier."].join("\n"));
 L.push("**Where "+a.co+" stands:** "+(r.total>=80?"your answers match the vanguard profile.":r.total>=55?"you're ahead of the typical company, but not yet at vanguard level.":"you're in the same position as most companies: using AI without the foundations that make it pay."));

 L.push("## 3. Findings by foundation");
 Object.keys(P).forEach(k=>{
  L.push("### "+P[k].name+": "+r.pct[k]+"/100");
  Q.forEach((q,j)=>{if(q.p!==k)return;const v=ans[j];
   L.push("**"+q.q+"**\nYour answer: "+q.o[v]+".");
   L.push("- **Finding:** "+(v<=1?q.low:v===2?q.mid:q.high)+(v<3?"\n- **Action:** "+q.fix:"\n- **Action:** Keep it up, and write down how you do this so it survives staff changes."));
  });
 });

 L.push("## 4. Your 12-week roadmap");
 L.push("Ordered by your weakest foundations first. Aim for about one action a week, each owned by one named person.");
 const o=r.order,seq=[[o[0],0],[o[0],1],[o[1],0],[o[0],2],[o[1],1],[o[2],0],[o[0],3],[o[1],2],[o[3],0],[o[2],1],[o[1],3],[o[3],1]];
 L.push(seq.map((s,k)=>(k+1)+". **Week "+(k+1)+" · "+P[s[0]].name+":** "+fill(ACT[s[0]][s[1]])+" Owner: ______").join("\n"));

 L.push("## 5. AI use cases for "+a.ind);
 L.push("Start with the use case closest to revenue. For each one, write down the number it should move before you launch it.");
 L.push(uc.map((u,k)=>(k+1)+". "+u).join("\n"));

 L.push("## 6. KPI tracker");
 L.push("Record a baseline today and check it again every month. Bring these numbers to your monthly AI review.");
 L.push(Object.keys(P).map(k=>"- **"+P[k].name+":** "+KPI[k].join("; ")+". Baseline: ____ · Day 90: ____").join("\n"));

 L.push("## 7. Tools matched to your gaps");
 L.push("Listed for your two weakest foundations first. These are examples, not endorsements. Check each vendor's current plans, pricing and data terms.");
 [o[0],o[1],o[2],o[3]].forEach((k,idx)=>{L.push("### "+P[k].name+(idx<2?" (priority)":""));L.push(TOOLS[k].map(t=>"- "+t).join("\n"))});

 L.push("## 8. Responsible AI Policy");
 L.push("Ready to adopt. Replace the blanks, have each staff member sign it, and review it every six months.");
 L.push(policyBody());

 L.push("## 9. Team Pulse Survey");
 L.push("Send this anonymously to everyone now, and again on day 90. Each statement is scored 1 (strongly disagree) to 5 (strongly agree). Any statement averaging under 3 points to your next action.");
 L.push(SURVEY.map((s,k)=>(k+1)+". "+s).join("\n"));

 if(a.role&&a.role!=="Owner or executive"){
  L.push("## Bringing this to your leadership");
  L.push("You took this as a "+a.role.toLowerCase()+", which puts you in a strong position: most companies have no one who owns AI yet. Here's how to raise it.");
  L.push("1. Ask for 15 minutes, framed around money: \"I've put together a short assessment of where we could save time and money with AI. Can I walk you through it?\"\n2. Lead with the benchmark: most companies have seen no financial gain from AI, and the few that have built four specific foundations.\n3. Show the three priorities from section 1 and offer to own the first one yourself.\n4. Ask for one decision only: approval to run week 1 of the roadmap.\n5. Report back in 30 days with the number from your KPI tracker.");
 }
 L.push("## 10. Next steps");
 L.push("1. Assign an owner to each roadmap week by Friday.\n2. Adopt the policy in section 8 within 14 days.\n3. Retake Vanguard Check on day 90. Use the same company name and your score change will be shown automatically.");
 L.push("---\nVanguard Check is independent and not affiliated with PwC. Benchmarks: PwC 29th Global CEO Survey, January 2026. This report is guidance, not legal or security advice.");
 return L.join("\n\n");
}
function bar(p){const n=Math.round(p/10);return "▰".repeat(n)+"▱".repeat(10-n)}
function policyBody(){
 const c=about.co;
 return ["### "+c+" Responsible AI Policy",
 "**Effective date:** ________ · **AI owner:** ________ · **Next review:** ________",
 "**1. Purpose.** This policy explains how "+c+" staff may use artificial intelligence tools safely, legally and in a way that keeps customers' trust.",
 "**2. Scope.** It applies to all employees, contractors and anyone using AI tools on "+c+" work or with "+c+" data.",
 "**3. Approved tools.** Use only AI tools on the approved list kept by the AI owner, through company-managed accounts. Personal AI accounts may not be used for "+c+" work. To request a new tool, ask the AI owner.",
 "**4. Data you must never enter into an AI tool** (unless the tool is approved for that data type in writing):\n- Customer or employee personal information (names with contact details, ID numbers, health or financial details)\n- Passwords, access keys or security information\n- Confidential contracts, pricing or financial results that haven't been made public\n- Anything a client has asked us to keep confidential",
 "**5. Human review.** A person must review AI output before it is sent to a customer, published, or used for legal, financial, hiring or safety decisions. The reviewer is responsible for the final result, not the tool.",
 "**6. Accuracy.** AI can be confidently wrong. Check facts, figures, quotes and citations against a reliable source before relying on them.",
 "**7. Transparency.** Do not present AI-generated content as human-written where a customer would reasonably expect to know. Tell customers when they are talking to an automated assistant.",
 "**8. Fairness.** Do not use AI to make or materially influence decisions about people (hiring, pay, credit, service eligibility) without approval from the AI owner and a documented human review.",
 "**9. Intellectual property.** Do not ask AI tools to reproduce copyrighted material, competitors' confidential information or other people's likenesses. Check that AI-generated work is cleared for commercial use before you publish it.",
 "**10. Security.** Use multi-factor authentication on every AI account. Be alert to AI-generated phishing: verify any unusual request for money, credentials or data through a second channel.",
 "**11. Incidents.** Report suspected data exposure, harmful AI output or a security issue to the AI owner within 24 hours. Reporting a mistake will not, by itself, lead to discipline.",
 "**12. Training and review.** All staff complete AI policy training when they join and once a year. The AI owner reviews this policy every six months.",
 "**Acknowledgement.** I have read and will follow the "+c+" Responsible AI Policy.\nName: ______________ Signature: ______________ Date: ________"].join("\n\n");
}

const clean = (v, n) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, n);
function validInputs(x) {
  if (!x || !Array.isArray(x.ans) || x.ans.length !== Q.length) return null;
  if (!x.ans.every((v) => Number.isInteger(v) && v >= 0 && v <= 3)) return null;
  const a = x.about || {};
  const co = clean(a.co, 60);
  if (!co) return null;
  return {
    ans: x.ans,
    about: {
      co,
      ind: IND[a.ind] ? a.ind : "Other",
      size: ["1–10", "11–50", "51–200", "201–1,000", "1,000+"].includes(a.size) ? a.size : "1–10",
      role: ["Owner or executive", "Manager", "Employee"].includes(a.role) ? a.role : "Owner or executive",
    },
  };
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") || "";
  const cors = {
    "Access-Control-Allow-Origin": ORIGINS.includes(origin) ? origin : ORIGINS[0],
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Vary": "Origin",
  };
  const out = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  if (req.method !== "POST") return out(405, { error: "method" });

  let body;
  try { body = await req.json(); } catch { return out(400, { error: "bad_request" }); }

  // Before checkout: save the answers and hand back an id that rides through Stripe as client_reference_id.
  if (body.action === "draft") {
    const inputs = validInputs(body);
    if (!inputs) return out(400, { error: "bad_answers" });
    const d = await fetch(DRAFTS, { method: "POST", headers: { ...sbh, Prefer: "return=representation" }, body: JSON.stringify({ inputs }) });
    if (!d.ok) return out(500, { error: "draft_failed" });
    return out(200, { draft: (await d.json())[0].id });
  }
  const id = String(body.session_id || "");
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(id)) return out(400, { error: "bad_session" });

  // Already delivered? Always return the report for the answers bound to this purchase.
  const got = await fetch(SB + "?session_id=eq." + encodeURIComponent(id) + "&select=plan,inputs,created_at", { headers: sbh });
  let row = got.ok ? (await got.json())[0] : null;

  if (!row) {
    const key = Deno.env.get("STRIPE_KEY");
    if (!key) return out(503, { error: "not_configured" });
    const r = await fetch("https://api.stripe.com/v1/checkout/sessions/" + id, { headers: { Authorization: "Bearer " + key } });
    if (!r.ok) return out(404, { error: "unknown_session" });
    const s = await r.json();
    const plan = LINKS[s.payment_link];
    if (!plan) return out(403, { error: "wrong_product" });
    if (s.status !== "complete" || !(s.payment_status === "paid" || s.payment_status === "no_payment_required")) return out(402, { error: "unpaid" });
    let inputs = validInputs(body);
    const ref = String(s.client_reference_id || "");
    if (/^[0-9a-f-]{36}$/.test(ref)) {
      // Answers saved before checkout win, so the report always matches what the buyer paid for.
      const d = await fetch(DRAFTS + "?id=eq." + ref + "&select=inputs", { headers: sbh });
      const saved = d.ok ? (await d.json())[0] : null;
      if (saved) inputs = validInputs(saved.inputs) || inputs;
    }
    if (!inputs) return out(409, { error: "need_answers" });
    inputs.date = new Date(s.created * 1000).toISOString().slice(0, 10);
    const ins = await fetch(SB, {
      method: "POST",
      headers: { ...sbh, Prefer: "resolution=ignore-duplicates,return=minimal" },
      body: JSON.stringify({ session_id: id, plan, email: s.customer_details?.email ?? null, inputs }),
    });
    if (!ins.ok) return out(500, { error: "store_failed" });
    const again = await fetch(SB + "?session_id=eq." + encodeURIComponent(id) + "&select=plan,inputs,created_at", { headers: sbh });
    row = (await again.json())[0];
  }

  // The buyer asked us to delete their data (planning/data-deletion.md empties inputs): say so instead of crashing.
  if (!row || !row.inputs || !Array.isArray(row.inputs.ans) || !row.inputs.about) return out(410, { error: "deleted" });
  ans = row.inputs.ans; about = row.inputs.about;
  res = compute(); res.date = row.inputs.date || res.date;
  return out(200, { plan: row.plan, company: about.co, total: res.total, tier: res.tier, markdown: buildReport() });
});
