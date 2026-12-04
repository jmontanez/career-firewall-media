# Planning note: Firewall Files (Instagram story series)

Short version of the six planning docs. This changes how reels are written and routed. No site or backend changes.

## 1. PRD

**Goal:** Instagram stops posting random advice clips and posts a branded story series that makes viewers think "that's me, I go through the exact same thing." Each story leads to something useful, and a few lead to a sale.

**Framework** (from Viralish): entertain the masses, educate the interested, sell to the committed.

| Pillar | Share of posts | What it is | Measure |
| --- | --- | --- | --- |
| Entertain | ~60% | Firewall Files story reels | Shares, average watch time |
| Educate | ~30% | Interview Shorts, carousels, prompt-library posts | Saves, follows |
| Sell | ~10% | A direct offer with a comment keyword or bio link | Comments, DMs, signups |

**Story format** (every Firewall Files episode):

1. **Hook:** the painful moment, on screen and spoken in the first 2 seconds.
2. **Tension:** what it felt like and what I didn't know yet.
3. **Turn:** the lesson.
4. **Payoff:** one thing the viewer can do today.
5. **Soft CTA:** points to one educate piece or offer.

**Rules**
- Every story is true and something Jason is willing to share. PR #20 took his personal layoff story off the site, so layoff stories need his OK first. A story built from viewer comments is allowed only if the caption says so.
- Each story points to exactly one next step that already exists (a prompt number, a carousel, a free skill or a product).
- The voiceover uses Jason's cloned voice in vidIQ ("My authorized voice").

**Out of scope for now:** automatic comment-keyword DMs (needs ManyChat or similar, see decision below), any new site pages, and posting automatically.

## 2. TRD

- Content is still made in the Claude cloud sessions that make today's skits. Finished files go to the `media` branch, the same as now.
- Each episode has one spec file: `stories/fNN/spec.json` on the `media` branch. It's a copy of `stories/spec.example.json` from `main`.
- Rendered files sit next to the spec: `stories/fNN/fNN-<slug>.mp4` and `stories/fNN/fNN-cover.jpg`.
- Bio-link CTAs go to existing pages. Signups are tagged with `source = 'ig-fNN'` in `cf_waitlist`, using the insert-only form that's already there.
- Metrics come from Metricool or vidIQ Instagram analytics, read by hand once a week and written back into the spec's `results` block.

## 3. App flow (how an episode gets made)

1. **Pick a story.** Jason gives a true moment, or picks one from the hook bank below.
2. **Fill in the spec.** The session copies the template and fills in every field, keeping each beat under its word limit.
3. **Jason approves the spec.** He checks `true_story.is_true` and `true_story.ok_to_share`. Status changes from `draft` to `approved`. Nothing is rendered before this.
4. **Voice and render.** The vidIQ cloned voice reads the script, and the session renders the reel with the series title card, `File #NN` and the end card. Status changes to `rendered`.
5. **Post.** Status changes to `posted`, with the date and URL filled in.
6. **Weekly review.** The week's numbers go into `results`. Episodes with the best shares and watch time decide which hooks get follow-ups.

## 4. UI/UX brief (the look of the series)

- **Title card (0 to 2 s):** the hook as large on-screen text over the first spoken line. A small "FIREWALL FILES · #NN" tag in a corner.
- **Same every time:** one font, one accent color (the site's orange), the episode number and the same end card. The end card shows the CTA line and "Follow for the next file."
- **Captions** burned in, because most people watch muted.
- **Length** 25 to 35 seconds, about 75 spoken words in total.

| Beat | Word limit | About |
| --- | --- | --- |
| Hook | 12 | 2 s |
| Tension | 18 | 7 s |
| Turn | 22 | 9 s |
| Payoff | 15 | 6 s |
| CTA | 10 | 4 s |

## 5. Backend schema

No database changes. The new file is `stories/spec.example.json`, and each episode copies it. Its fields:

- `series`, `file_no`, `slug`, `pillar`, `status`
- `true_story`: `is_true`, `ok_to_share`, `notes`
- `script`: `hook` (`on_screen`, `spoken`), `tension`, `turn`, `payoff`
- `cta`: `type` (`soft`, `bio`, `keyword`), `text`, `keyword`
- `links_to`: `kind`, `ref`, `url`
- `production`: voice, target length, file names
- `posted`: date and URL
- `results`: shares, average watch seconds, saves, follows, comments, signups

## 6. Implementation plan

1. Add this note and `stories/spec.example.json` to `main` (this change).
2. Point the cloud content sessions at the template: "Before writing a story reel, copy `stories/spec.example.json`, fill it in, and wait for Jason's approval."
3. Make the title card and end card once, then reuse them.
4. Make File #01 from an approved hook and post it. Swap about 6 of every 10 skits and loops for Firewall Files episodes.
5. Run it for 2 weeks, then compare shares and watch time with the last 2 weeks of skits.
6. **Decision for Jason:** whether to add ManyChat (or similar) for comment-keyword DMs on sell posts. Until then, sell posts say "link in bio."

## Hook bank (fill in true details only)

| # | Hook | Points to |
| --- | --- | --- |
| 1 | "A 15-minute 'quick sync' showed up on my calendar. No agenda. I didn't sleep that night." | Skit ep27 |
| 2 | "100 applications. Zero callbacks. The problem was the top third of my resume." | Prompt #34 |
| 3 | "The interviewer asked 'How do you use AI?' and I froze." | Prompt #30, then Interview Firewall |
| 4 | "I found out I was passed over for promotion from the org-chart email." | Resume Coach skill |
| 5 | "They asked me to train my replacement, and I said yes before I understood what that meant." | RIF Readiness Kit |
