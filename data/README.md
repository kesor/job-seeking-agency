# data.json

Anonymized snapshot as of 23 December 2026. No employer names, job titles, people, links or
job IDs. One row per application in `applications`; the other keys are aggregates.

| Key | What it holds |
| --- | --- |
| `asof` | Date of the snapshot, `2026-12-23`. |
| `applications` | 434 rows. `kind` is the role family, `channel` is `company site`, `easy apply` or `null`, `applied` and `rejected` are ISO dates, `state` is `rejected`, `waiting` or `open`. Rows with a human reply also carry `reply` (`call`, `email` or `no`), `first` (the first reply date), `held` and `booked` (conversation dates). Rows of the same day are shuffled. |
| `platforms` | `[name, count]` for the system behind each application form. 16 early rows have no channel and are not in this list. |
| `search` | `{day, read, applied}` per search: postings saved and applications sent from them. |
| `stops` | Attempts where an agent stopped: `why` (`[reason, count]`), `stops`, `jobs`, `later_sent`, `never_sent`, `submitted_by_agents`, `tried`. |
| `words` | Five terms the postings asked for that the CV did not use on 5 December: `{term, asked, now}`. |
| `versions` | The ten CV variants, with label, role line, first skills row and project order. |
| `platform_notes` | Number of career-site note files written by the agents. |

Counts: 434 sent, 168 rejected, 258 waiting, 8 open with a person, 16 human replies, 13
conversations. Every rejection has a date.
