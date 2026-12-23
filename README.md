# Job seeking with agents

How I ran a 30-day job search with coding agents: 434 tailored applications, 168 rejections, 16 human replies, 13 conversations. The slides, the dashboard, the anonymized data and the browser tools I used.

**Slides:** https://kesor.github.io/job-seeking-agency/  
**Dashboard:** https://kesor.github.io/job-seeking-agency/dashboard.html  
**PDF:** [job-seeking-with-agents.pdf](job-seeking-with-agents.pdf)

## Who I am

I am Evgeny Zislis, a principal engineer based in Israel. I spent six years in a CTO Office, working on cloud architecture, platform engineering and AI tooling. Before that I founded and ran a DevOps consultancy for nearly a decade. I was laid off in November 2026.

## What I am looking for

A senior principal or staff engineering role in platform, cloud or AI engineering, or a platform leadership role. Hands-on work, close to the technology, with AI coding agents as part of the daily toolkit.

## What I tried

I built a small job-seeking agency out of files and coding agents. Over 30 days it read 715 postings and sent 434 tailored applications. Agents recorded 400 of them as submitted; 34 have no submission line in the attempt log.

| Outcome | Count |
| --- | ---: |
| Applications sent | 434 |
| Rejections | 168 |
| No answer yet | 258 |
| A person replied | 16 |
| Led to a conversation | 13 |
| Still open with a person | 8 |

The conversation rate was 3.0%. Published figures put cold technical applications at 3.2% to 3.6% for an interview, and referred candidates at about 40%. My numbers are conversations rather than interviews, so the comparison is rough.

## What worked

- **A person on the other side.** All 13 conversations came from a human reply. Cold applications were a lottery.
- **Company sites slightly more than Easy Apply.** 2.8% conversations through company sites against 2.4% through LinkedIn Easy Apply. Small numbers, so I read it as a hint.
- **Principal and staff roles.** 3 conversations from 21 applications, against none from 83 architect and director applications.
- **A written playbook.** 24 sets of notes for the 24 career sites I met, with selectors, traps and success text, meant the next agent spent less time on the same form.
- **A stop rule.** Agents stopped 164 times on 127 jobs when a required question was not in the playbook. I answered once, added it to the playbook, and 79 of those jobs went out later.
- **One clock for all agents.** After six agents got HTTP 429 from LinkedIn, a shared gate kept page loads 20 seconds apart and paused every agent for five minutes after a 429.

## What didn't work

- **Volume alone.** 434 cold applications led to 13 conversations. Most rejections came within four days; the rest was silence.
- **Architect and director titles.** 83 applications, zero conversations. The evidence did not match the title screen.
- **Guessing on forms.** 90 stops were for questions the agent could not answer from my facts.
- **Easy Apply limits.** LinkedIn's daily cap hit after about 30 submissions one day and about 10 another day.
- **A general CV.** Tailoring helped, but the market still filtered on level and role family.

## What I would do differently

- Cap serious processes at four and prepare for them.
- Find a person for every posting. Referred candidates convert at about 40% against 3% cold.
- Show work before asking: one useful open-source contribution or a short note about a problem the team has.
- Apply to fewer roles per employer. Two employers received more than ten applications from me.
- Keep the agents for the boring part: search, tailoring, forms and logging. Keep the human for judgment, captchas and calls.

## How it works

1. **Find.** A script runs 15 LinkedIn searches in the logged-in tab and saves each description to `jobs.json`.
2. **Tailor.** Every claim lives in one facts file (`cv.toml`). Ten overlays in `variants.toml` change the role line, opener, project order and skills. `tailor.py --jd <id>` picks one and orders projects, skills and job bullets by keyword overlap. `check.py` gates the PDF: banned phrases, colon and dash rules, bold results, two pages, baseline grid and `pdftotext` contacts.
3. **Apply.** Agents drive a headed Chrome over the Chrome DevTools Protocol on port 9229. `act.mjs` sends trusted input events, because React and Workday forms ignore `el.click()` and `el.value =`. File choosers are intercepted so uploads never open a desktop dialog. A shared gate keeps LinkedIn at one page load every 20 seconds and pauses all agents for five minutes after an HTTP 429.
4. **Read back.** Every send is logged in `sent.md` with the hashes of `cv.toml` and `variants.toml` that built the PDF. `sent.py --check` shows which past sends no longer match today's sources. The tracking deck and Gmail supplied reply dates. `data.json` joins everything for the dashboard and the slides.

## Repository contents

| Path | What it is |
| --- | --- |
| `index.html` | The slides, self-contained. Arrow keys move between slides. |
| `dashboard.html` | The dashboard on the same data. Filter by role family and channel. |
| `job-seeking-with-agents.pdf` | Printable version of the slides. |
| `data/data.json` | Anonymized application rows and aggregates. No employer names, people or job IDs. |
| `data/README.md` | Schema for the data file. |
| `code/` | Browser, rate-limit and search helpers, extracted from the working setup and sanitized. |
| `linkedin-post.md` | A short post to share the repository. |

## Data notes

- Dates are 23 December 2026. All 168 rejection dates are known.
- `applications` has one row per application: role family, channel, applied date, state, rejection date, first human reply and conversation dates. Rows of the same day are shuffled.
- `platforms`, `search`, `stops` and `words` are aggregates.
- No company names, job titles, people, links or job IDs are in the data.
- The 16 first replies include two email-only replies and one call that only said no. The slides count conversations separately.

## Code notes

The files in `code/` are examples, not a product. They assume a Chrome instance started with `--remote-debugging-port=9229` and a profile that is already logged in. Selectors for each career site change often, which is why the playbook and platform notes matter more than the code.

- `cdp.mjs`: minimal Chrome DevTools Protocol client over Node's built-in WebSocket.
- `newtab.mjs`: opens a background tab so it does not steal focus from a captcha tab.
- `act.mjs`: trusted clicks, typing, file uploads, screenshots and iframe piercing.
- `search.js`: runs inside the LinkedIn tab and fetches result cards for a list of keywords.
- `li-gate.sh`: one shared clock across agents, with a five-minute pause on HTTP 429.
- `captcha-wait.sh`: brings one captcha tab to the front, notifies a human and waits for the success text.

## Use

Look at the slides, read the data, copy what helps. No employer names are included because the story is the method, not the list of companies.
