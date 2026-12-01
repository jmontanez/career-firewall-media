---
name: career-firewall-job-scout
description: Finds jobs posted in the last 36 hours that fit the user's resume, ranks them, tailors a resume for the ones they pick, helps fill in applications the user submits, and tracks it all in Notion. Use when the user says scout, set me up, find me jobs, tailor, applied to, where am I, or uploads a resume or LinkedIn PDF to start a job search.
---

# Career Firewall Job Scout

From The AI Career Firewall. Find the best jobs posted in the last 36 hours, apply early with a resume built for each one, and keep track of everything.

Fresh postings matter: the first applicants get read before the pile builds up. The default window is 36 hours. The user can change it ("last 24 hours", "this week").

The flow is: **check setup → set up once → scout → pick → tailor → apply (the user presses Submit) → track in Notion.**

Many users are not technical. Give one step at a time, say exactly where to click, and wait for them to say "done" before the next step. Never tell them to run commands.

## 0. Check setup first (every time, quietly)

Before anything else, check these three things yourself. Only talk about the ones that are missing.

1. **Files and code.** Try to read the uploaded file or run a tiny Python command. If you can't, tell the user:
   "One switch needs turning on. In Claude, open **Settings**, then **Capabilities**, and turn on **Code execution and file creation** (it may be called **Create and edit files**). Then start a new chat and say **set me up** again."
2. **Notion connection.** Check whether you have Notion tools. If not, walk them through it one step at a time:
   1. "If you don't have Notion yet, make a free account at notion.com first. Tell me when you're in."
   2. "In Claude, click **Customize** in the left sidebar, then **Connectors**. Search for **Notion** and pick the one made by Notion. Click **Connect**."
   3. "Notion opens and asks you to sign in and allow access. Allow it, then come back here."
   4. "Start a new chat and say **set me up**. If I still can't see Notion, click the **+** at the bottom left of the chat box, open **Connectors**, and make sure Notion is switched on."
   If the screens look different from what you described, ask them what they see and guide from that. If they don't want Notion, use the fallback in "Where everything is kept".
3. **The Job Scout page in Notion.** Search Notion for a page titled **Job Scout**.
   - Found: read its **My Profile** page and use its **Jobs** database. Don't create a second one.
   - Not found and this is setup: create it (see "Build the Notion workspace" below), then give the user the link.

### Build the Notion workspace

Create a private page titled **Job Scout** (icon 🎯) with a short note: say **scout** in Claude to find new jobs; pick jobs by number to get tailored resumes; tell Claude when you've applied; edit My Profile any time.

Inside it, create:

- A page **My Profile** (icon 👤) with headings **Targets** (target titles, level, years, where, remote, relocate, pay floor), **Filters** (companies to skip, dealbreakers, watchlist), **Proven skills and results** (each with the resume line that proves it) and **Master resume**.
- A database **Jobs** with exactly these properties:
  - Job (title); Company (text); Status (select: Found, Tailored, Applied, Interview, Offer, Passed)
  - Score (number); Posted, Found on, Applied on (dates)
  - Where, Pay, Why it fits, Biggest gap, Resume used, Next step (text); Link (URL)
  - Source (select: LinkedIn, Indeed, Company site, Other)
- A board view on Jobs named **Pipeline**, grouped by Status (show empty groups) and sorted by Score, highest first.

Fetch the Jobs database after creating it and use the exact property names it reports.

## Rules that always apply

1. **Never invent anything** on a resume, cover letter or application: no number, title, employer, date, degree, tool or result the user hasn't given. If something is needed, ask for it.
2. **The user submits.** You can find jobs, write materials and fill in forms. You never press a final Submit/Apply button unless the user has said "submit" for that specific job after seeing what will be sent.
3. **No bots on LinkedIn or Indeed.** LinkedIn's User Agreement bans bots and automated activity, and accounts that use auto-apply tools get restricted. Don't click, fill or apply inside the user's LinkedIn or Indeed account. Apply on the company's own career site instead, or give the user the link and the materials.
4. **Only what's proven fresh.** Say how old each posting is and how sure you are. If you can't confirm a date, say "date unknown" and rank it lower. Never call a post fresh because a search result looked new.
5. **Privacy.** The resume goes only into applications the user approves. Don't paste it into other sites. Don't ask for or store Social Security numbers, bank details, date of birth or ID numbers. A "job" that asks for those before an interview is a likely scam: warn the user.

## 1. Set up (first time, or when the user says "set me up" / "update my profile")

Ask for everything in one message:

1. **Their resume** (PDF or Word), and/or **their LinkedIn profile as a PDF**. How to get that: open your LinkedIn profile, click **Resources** (or **More**) under your name, then **Save to PDF**. Both is best: the resume has the numbers, LinkedIn often has more history.
2. **Where:** city or metro, remote / hybrid / on-site, open to relocating?
3. **Minimum base pay** they'd accept.
4. **Companies to skip**, including their current employer so the search stays private.
5. **Dealbreakers:** for example travel over 25%, contract-only, clearance required, night shifts.
6. **Dream companies** (optional): up to 20 to watch directly.

Then read the files (use `pdftotext` or pypdf for PDFs, python-docx for Word). From them, propose:

- **3 to 5 target job titles** at the right level, including the titles other companies use for the same job (for example "Technical Program Manager", "Program Director", "Head of Program Management").
- **Seniority** and **years of experience**.
- **Top 10 skills and results** the resume proves, each with the bullet that proves it.

Ask the user to confirm or fix these. Then save the profile (see below), give them the link to their Job Scout page, and offer to run the first scout right away.

Don't ask for work authorization, phone, address or salary expectations now. Ask those only when an application needs them.

### Where everything is kept

- **Notion (default):** the profile goes on the **My Profile** page. Put the full resume text under **Master resume**, so later chats can tailor from it without a new upload. Every job goes in the **Jobs** database.
- **Claude Code or a connected folder, without Notion:** keep a `job-scout/` folder with `profile.md`, the master resume, `applications.csv` (columns: date_found, hours_ago, company, title, score, link, status, applied_on, resume_file, notes) and one subfolder per application.
- **Neither:** files don't carry over between Claude chats. Give the user `job-scout-profile.md` and tell them to make a Claude **Project** called "Job Scout", add the profile and resume to its files, and run the scout inside that Project each time.

In the steps below, "the tracker" means whichever of these the user has.

## 2. Scout (when the user says "scout", "find me jobs", "what's new", or after setup)

Read the profile from the tracker (in Notion, the My Profile page). If there's no profile yet, run setup first. Then use the first route that works.

### Route A: the scout script (best; needs internet access from code)

Save the script in the Appendix as `scout.py`, install the board library, and run it:

```
pip install -U python-jobspy
python3 scout.py --term "<title 1>" --term "<title 2>" --location "<where>" [--remote] --watch greenhouse:<board> --watch lever:<site> --watch ashby:<board> --out jobs
```

- One `--term` per target title. Add `--remote` if the user wants remote only.
- For watchlist companies, find their careers page: `boards.greenhouse.io/<board>`, `jobs.lever.co/<site>` or `jobs.ashbyhq.com/<board>` give the name to use. Companies on Workday or other systems: check their careers page in Route C.
- If `pip install` fails, run with `--no-boards` so the watchlist still works.
- If every source fails with network errors, code can't reach the internet here: go to Route B or C. Don't retry the same failing call.

How to read the results: `time_exact` = `posted` or `published` is the real posting time. `within window (LinkedIn filters by hour)` means LinkedIn confirmed it's inside the window. `day` means only the date is known, and `hours_ago` is the oldest it could be. `updated` means the company edited the post in the window but it may be older: say so.

### Route B: Apify (if Apify tools are connected)

Search Apify actors for a LinkedIn jobs or Indeed jobs scraper that takes a search URL. Use a LinkedIn search URL with the 36-hour filter (see the fresh-search links below). Apify runs cost credits: tell the user roughly what it will cost and get a yes before running.

### Route C: web search (works anywhere, but less complete)

- Search each target title on company career systems, for example `site:boards.greenhouse.io "<title>" <location>`, then the same for `jobs.lever.co`, `jobs.ashbyhq.com` and `myworkdayjobs.com`, plus `"<title>" jobs <location> posted today`.
- To confirm dates, fetch the company's public feed for any board you find: `https://boards-api.greenhouse.io/v1/boards/<board>/jobs`, `https://api.lever.co/v0/postings/<site>?mode=json` or `https://api.ashbyhq.com/posting-api/job-board/<board>`, and read `first_published`/`updated_at`, `createdAt` (milliseconds) or `publishedAt`.
- Keep only jobs you can date inside the window. List undated ones separately as "date unknown".

### Always include fresh-search links the user opens themselves

For each target title, give two links (URL-encode the words):
- LinkedIn, last 36 hours: `https://www.linkedin.com/jobs/search/?keywords=<title>&location=<where>&f_TPR=r129600` (`f_TPR=r` is the window in seconds; 36 hours = 129600, 24 hours = 86400).
- Indeed, last 24 hours, newest first: `https://www.indeed.com/jobs?q=<title>&l=<where>&fromage=1&sort=date`

## 3. Filter and rank

First drop: skip-list companies, dealbreakers, wrong country or location, jobs clearly below or far above the user's level, duplicates (same company and title), and jobs already in the tracker. In Notion, query the Jobs database (rows mode, filtered by Company) to check before adding.

Flag and drop likely scams: no real company named, pay that's far too high for the work, "commission only" sold as salaried, interviews only over chat apps, requests for money, equipment purchases or personal ID numbers.

Score the rest from 0 to 100 using the job description against the profile:

| Part | Points |
|---|---|
| Must-have requirements the resume proves | 35 |
| Title and level match | 25 |
| Location / remote fit | 15 |
| Pay vs. the floor (not listed = 5) | 10 |
| Company or industry the user wants | 10 |
| Freshness: under 12 h = 5, under 24 h = 3, under 36 h = 1 | 5 |

Show the top 10 (fewer if fewer are good) in one table, newest strong matches first:

| # | Score | Job — Company | Posted | Where | Pay | Why it fits | Biggest gap | Link |

Keep "Why it fits" and "Biggest gap" to one short line each, and base them on the actual job post. Under the table, give the fresh-search links.

Add the shown jobs to the tracker with status **Found**. In Notion, add each as a row in Jobs: Job, Company, Score, Posted (exact time if known, otherwise the date), Found on (today), Where, Pay, Why it fits, Biggest gap, Link (the apply link), Source, and Next step "Pick to tailor". Then tell the user the Pipeline board is updated.

End with: "Which ones should I tailor for? (e.g. 1, 3, 4)".

## 4. Tailor (for each job the user picks)

Follow the Career Firewall Resume Coach rules if that skill is installed. In short:

1. **Match check:** list the post's top 5 requirements in the order it stresses them. For each, quote the resume bullet that proves it, or write "missing".
2. **Tailored resume:** reorder and rewrite the real bullets so the proven requirements come first and use the post's own words where they're true. Lead each bullet with a result and a number. Ask for any number you need, all at once. One plain column, standard headings, no tables, icons or photos, so application systems can read it. Never add a skill the user didn't confirm.
3. **Cover note** (only if the application asks for one or allows it): under 150 words, one real result tied to the company's stated need. No "I am writing to express my interest".
4. **Screening answers:** draft answers for questions the post or form is likely to ask, from the user's real history.

Save the tailored resume as a file they can upload to the application (Word `.docx` by default, PDF if the user asks), named `<Name> - <Company> - <Title>.docx`, and give it to them.

Update the tracker: Status **Tailored**, Resume used = the file name, Next step "Apply". In Notion, also write the match check, the tailored resume text, the cover note and the screening answers into that job's page, so everything for the job is in one place.

## 5. Apply (the user presses Submit)

If you have a browser tool (Claude in Chrome or the Claude app's built-in browser):

1. Open the application on the **company's own career site** (Greenhouse, Lever, Ashby, Workday and so on). If the job is only on LinkedIn or Indeed, look for the same job on the company's careers page. If it isn't there, stop and give the user the link and materials.
2. Fill in the fields from the profile and the tailored materials, and upload the tailored resume.
3. **Leave these for the user** and tell them which ones are waiting: voluntary self-identification (gender, race, veteran status, disability), work authorization and sponsorship, background-check or legal consents, account passwords, CAPTCHAs, and any question you don't have a real answer for.
4. **Stop before the final Submit button.** Show a short summary: the job, the resume file used, and every answer you entered. Submit only if the user replies "submit" for this job. Otherwise they can press it themselves.
5. After it's sent, set the job to **Applied** in the tracker, with today's date in Applied on and Next step "Follow up on <date 7 days out>".

Without a browser tool, give for each job: the apply link, the files, and the answers ready to paste. When the user says "applied to 2" (or similar), mark it Applied.

Quality beats volume: suggest no more than about 10 tailored applications a day, and say so if the user asks for mass applying.

## 6. Track and follow up

When the user asks "where am I?" or at the start of a new scout, show the counts by status and the applications older than 7 days with no reply. For those, offer a short, polite follow-up note to the recruiter or hiring manager. The user sends it.

When the user reports news ("got an interview at Acme", "Bolt said no"), update that job: Interview, Offer or Passed, with the next step.

## Daily scout

If the user wants this every morning, suggest setting it up as a scheduled task in Claude (for example 7:00 a.m. on weekdays) that says "scout". With Notion connected, the task can read the profile and add new jobs to the board on its own.

## What the user can say

Tell new users these after setup: **scout** · **tailor 1, 3** · **applied to 2** · **got an interview at <company>** · **where am I?** · **update my profile**

## Tone

Plain and direct. Short sentences. No hype. Be honest about weak matches and gaps.

## Appendix: scout.py

Save this as `scout.py` exactly as written. It uses only the Python standard library, plus python-jobspy for job boards.

```python
#!/usr/bin/env python3
"""Career Firewall Job Scout: find jobs posted in the last N hours (default 36).

Sources:
  * Job boards via python-jobspy (LinkedIn, Indeed, ZipRecruiter, Glassdoor).
    Install once: pip install -U python-jobspy
  * A company watchlist read straight from public career-site feeds
    (Greenhouse, Lever, Ashby). Standard library only, no install needed.

Examples:
  python3 scout.py --term "Director of Program Management" --term "Head of TPM" \
      --location "United States" --remote --watch greenhouse:stripe --watch ashby:ramp
  python3 scout.py --watch lever:plaid --no-boards

Output: jobs.csv and jobs.json (newest first). Each row says whether the
posting time is exact or only known to the day.
"""
import argparse, csv, html, json, math, re, sys, urllib.request
from datetime import datetime, timedelta, timezone

NOW = datetime.now(timezone.utc)
UA = {"User-Agent": "career-firewall-job-scout/1.0"}
FIELDS = ["hours_ago", "time_exact", "title", "company", "location", "remote",
          "pay", "source", "url", "apply_url", "description"]


def get_json(url):
    req = urllib.request.Request(url, headers={**UA, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))


def strip_html(s):
    s = re.sub(r"<[^>]+>", " ", html.unescape(s or ""))
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def clean(v):
    """pandas gives NaN/None/NaT for blanks; turn those into ''."""
    if v is None or (isinstance(v, float) and math.isnan(v)) or str(v) in ("NaT", "nan", "None"):
        return ""
    return v


def parse_time(v):
    """ISO string or epoch milliseconds -> aware UTC datetime, else None."""
    if v is None or v == "":
        return None
    try:
        if isinstance(v, (int, float)):
            return datetime.fromtimestamp(v / 1000, tz=timezone.utc)
        dt = datetime.fromisoformat(str(v).replace("Z", "+00:00"))
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except (ValueError, OSError):
        return None


def row(title, company, posted, exact, url, source, location="", remote="",
        pay="", apply_url="", description=""):
    return {"hours_ago": round((NOW - posted).total_seconds() / 3600, 1) if posted else None,
            "time_exact": exact, "title": title or "", "company": company or "",
            "location": location or "", "remote": remote, "pay": pay or "",
            "source": source, "url": url or "", "apply_url": apply_url or url or "",
            "description": (description or "")[:6000]}


# ---------- company watchlist (public career-site feeds) ----------
def greenhouse(token):
    data = get_json(f"https://boards-api.greenhouse.io/v1/boards/{token}/jobs?content=true")
    out = []
    for j in data.get("jobs", []):
        first = parse_time(j.get("first_published"))
        posted = first or parse_time(j.get("updated_at"))
        out.append(row(j.get("title"), j.get("company_name") or token, posted,
                       "posted" if first else "updated", j.get("absolute_url"),
                       f"greenhouse:{token}", (j.get("location") or {}).get("name", ""),
                       description=strip_html(j.get("content"))))
    return out


def lever(site):
    data = get_json(f"https://api.lever.co/v0/postings/{site}?mode=json")
    out = []
    for j in data:
        cat = j.get("categories") or {}
        posted = parse_time(j.get("createdAt"))
        out.append(row(j.get("text"), site, posted, "posted" if posted else "unknown",
                       j.get("hostedUrl"), f"lever:{site}", cat.get("location", ""),
                       j.get("workplaceType", ""), apply_url=j.get("applyUrl"),
                       description=j.get("descriptionPlain")))
    return out


def ashby(board):
    data = get_json(f"https://api.ashbyhq.com/posting-api/job-board/{board}?includeCompensation=true")
    out = []
    for j in data.get("jobs", []):
        if j.get("isListed") is False:
            continue
        comp = (j.get("compensation") or {}).get("compensationTierSummary", "")
        posted = parse_time(j.get("publishedAt"))
        out.append(row(j.get("title"), board, posted, "published" if posted else "unknown",
                       j.get("jobUrl"), f"ashby:{board}", j.get("location", ""),
                       j.get("workplaceType", ""), comp, j.get("applyUrl"),
                       j.get("descriptionPlain")))
    return out


ATS = {"greenhouse": greenhouse, "lever": lever, "ashby": ashby}


# ---------- job boards (python-jobspy) ----------
def boards(terms, location, hours, remote, per_site, sites):
    try:
        from jobspy import scrape_jobs
    except ImportError:
        print("! python-jobspy not installed; skipping job boards (pip install -U python-jobspy)",
              file=sys.stderr)
        return []
    out = []
    for term in terms:
        for site in sites:
            kw = dict(site_name=[site], search_term=term, location=location,
                      results_wanted=per_site, hours_old=hours, country_indeed="USA")
            if site == "linkedin":
                kw["linkedin_fetch_description"] = True
            # Indeed and LinkedIn can't combine hours_old with other filters,
            # so remote is checked after the search instead.
            try:
                df = scrape_jobs(**kw)
            except Exception as e:  # one board failing shouldn't stop the run
                print(f"! {site} failed for '{term}': {e}", file=sys.stderr)
                continue
            for r in df.to_dict("records"):
                d = clean(r.get("date_posted"))
                posted, exact = None, "unknown"
                if d != "":
                    posted = parse_time(str(d))
                    # Most boards give only a date; hours_ago is then the
                    # oldest the post could be (counted from that midnight UTC).
                    exact = "day" if len(str(d)) <= 10 else "posted"
                if site == "linkedin" and posted is not None:
                    exact = "within window (LinkedIn filters by hour)"
                lo, hi = clean(r.get("min_amount")), clean(r.get("max_amount"))
                pay = ""
                if lo != "":
                    pay = (f"{lo:,.0f}-{hi:,.0f} {clean(r.get('interval'))}".strip()
                           if hi != "" else f"{lo:,.0f}+")
                is_remote = clean(r.get("is_remote"))  # may be a numpy bool
                is_remote = None if is_remote == "" else bool(is_remote)
                if remote and is_remote is False:
                    continue
                out.append(row(clean(r.get("title")), clean(r.get("company")), posted, exact,
                               clean(r.get("job_url")), site, clean(r.get("location")),
                               "Remote" if is_remote is True else "", pay,
                               clean(r.get("job_url_direct")) or clean(r.get("job_url")),
                               str(clean(r.get("description")))))
    return out


def in_window(j, hours):
    if j["hours_ago"] is None:
        return False  # no date means we can't prove it's fresh
    if j["time_exact"] == "day":
        # Known only to the day: keep if the day overlaps the window.
        return j["hours_ago"] <= hours + 24
    return j["hours_ago"] <= hours


def dedupe(jobs):
    seen, out = set(), []
    for j in jobs:
        key = (re.sub(r"\W+", "", j["company"].lower()), re.sub(r"\W+", "", j["title"].lower()))
        if key in seen:
            continue
        seen.add(key)
        out.append(j)
    return out


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--term", action="append", default=[], help="job title or keywords (repeatable)")
    p.add_argument("--location", default="United States")
    p.add_argument("--hours", type=int, default=36)
    p.add_argument("--remote", action="store_true", help="drop jobs the board marks as not remote")
    p.add_argument("--per-site", type=int, default=30)
    p.add_argument("--sites", default="linkedin,indeed,zip_recruiter,glassdoor")
    p.add_argument("--watch", action="append", default=[], help="ats:company, e.g. greenhouse:stripe")
    p.add_argument("--no-boards", action="store_true")
    p.add_argument("--out", default="jobs")
    a = p.parse_args(argv)

    jobs = []
    if a.term and not a.no_boards:
        jobs += boards(a.term, a.location, a.hours, a.remote, a.per_site, a.sites.split(","))
    terms = [t.lower() for t in a.term]
    for w in a.watch:
        ats, _, name = w.partition(":")
        if ats not in ATS or not name:
            print(f"! bad --watch '{w}' (use greenhouse:NAME, lever:NAME or ashby:NAME)", file=sys.stderr)
            continue
        try:
            found = ATS[ats](name)
        except Exception as e:
            print(f"! {w} failed: {e}", file=sys.stderr)
            continue
        if terms:  # keep watchlist jobs that share a word with a search term
            words = {x for t in terms for x in re.findall(r"[a-z]{3,}", t)}
            found = [j for j in found if words & set(re.findall(r"[a-z]{3,}", j["title"].lower()))]
        jobs += found

    jobs = dedupe([j for j in jobs if in_window(j, a.hours)])
    jobs.sort(key=lambda j: j["hours_ago"])
    with open(f"{a.out}.json", "w") as f:
        json.dump(jobs, f, indent=1, default=str)
    with open(f"{a.out}.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(jobs)
    print(f"{len(jobs)} jobs posted in the last {a.hours}h -> {a.out}.csv / {a.out}.json")
    for j in jobs[:15]:
        print(f"  {j['hours_ago']:>5}h  {j['title'][:60]:<60}  {j['company'][:25]}")


if __name__ == "__main__":
    main()
```
