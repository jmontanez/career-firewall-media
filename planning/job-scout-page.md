# Planning note: Job Scout page (aicareerfirewall.com/job-scout/)

Short version of the six planning docs for a one-page addition to the existing static site.

1. **PRD:** A free page that offers the Career Firewall Job Scout Claude skill as a download, explains what it does in plain words, shows 4 setup steps and the everyday commands, and offers a "want a web version?" waitlist to measure demand for a hosted tool.
2. **TRD:** Static HTML/CSS on GitHub Pages (docs/), existing site.css. ZIP served from docs/downloads/. Waitlist uses the existing waitlist.js → Supabase cf_waitlist (insert-only, publishable key) with product "job-scout-web". Page views and clicks via existing stats.js. No new backend, no new secrets.
3. **App flow:** Home "Free" section and new homepage card → /job-scout/ → "Download the skill (ZIP)" → setup steps (Claude settings → upload skill → connect Notion → say "set me up"). Secondary: waitlist form → success message on the page.
4. **UI/UX:** Same look as /free/ and /layoff-money/: dark theme, eyebrow + h1 + lead, card grid for "what it does", numbered steps, code-style box for commands, orange primary button, consent line under the form.
5. **Backend schema:** No changes. cf_waitlist rows: email, product = "job-scout-web", source = "job-scout-page", interviewing_soon = null.
6. **Implementation plan:** add SKILL.md to skills/ and ZIP to docs/downloads → build docs/job-scout/index.html → let waitlist.js take a per-form success message → add homepage card and Free-list link → add Job Scout to skills/README.md → local render check → security checklist → PR.
