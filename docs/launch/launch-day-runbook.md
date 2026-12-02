# Launch-day runbook — T-7 → T+7

> **Launch-preparation material.** Roles: **[founder]** does every public act — posting, commenting,
> submitting, emailing, changing GitHub Settings. **[agent]** prepares text, runs checks, drafts
> replies and fixes for founder review, and never posts or submits anything.
>
> **Suggested T-0:** Tuesday 2026-12-15, Show HN submitted 08:00–09:00 US Eastern (14:00–15:00
> CET). Tuesday–Thursday mornings US time are the conventional window; if T-0 slips, keep it on a
> Tuesday–Thursday and shift every row. Avoid the US holiday weeks from 2026-12-21 onward; if 12-15 slips, the next good window is mid-January.
>
> **Hard gate before T-0** (from [show-hn-draft.md](show-hn-draft.md)): the launch plan names a
> linked independent witness attestation as a HARD blocker, and [ATTESTATIONS.md](../../ATTESTATIONS.md)
> is at 0 today. The founder either gets one real witness row (start the ask at T-7 — see
> [witness-kit.md](witness-kit.md)) or records in writing that the launch goes out with "independent
> witnesses: 0" stated, as the drafts already do. No one may describe a witness that does not exist.

## Assets and where they come from

| Asset | File | Status at T-7 |
|---|---|---|
| Show HN title, body, first comment | [show-hn-final.md](show-hn-final.md) | ready; re-check numbers |
| X thread | [x-thread.md](x-thread.md) | needs `{{HERO_IMAGE}}`, `{{INSTALL_CMD}}`, `{{PAPER_URL}}` |
| LinkedIn | [linkedin-post.md](linkedin-post.md) | same placeholders |
| Reddit | [reddit-drafts.md](reddit-drafts.md) | live rules must be read by the founder |
| Directories, lists, newsletters | [distribution-targets.md](distribution-targets.md) | entries ready |
| Repo polish | [maturity-checklist.md](maturity-checklist.md) | Settings items are founder acts |
| Triage SLA | [week-1-triage.md](week-1-triage.md) | ready |

## Sequence

| Day | [founder] | [agent] |
|---|---|---|
| **T-7** (Tue 12-08) | Decide the witness question; send the witness kit to 2–3 people you do not control and ask them to file what they see, pass or fail. Do the Settings-UI items in maturity-checklist.md (social preview, Discussions decision). | Merge-ready check of lanes 1–4; fill placeholders once their PRs merge; re-run every gate locally. |
| **T-5** | Submit to the Claude plugin directory, Glama and mcp.so (reviews take days, so start now). Submit the awesome-claude-code web form. | Re-verify every link in every draft; diff draft claims against README/STATUS on main. |
| **T-3** | Dry-run: fresh machine or container, follow the README from zero, time it. | Run the [witness kit](witness-kit.md) replay and `bce demo` from the public registry; report any drift. |
| **T-1** | Final read of show-hn-final.md. Clear the calendar for T-0 08:00–16:00 US Eastern. | Confirm required CI contexts green on main HEAD; snapshot baseline metrics (below). |
| **T-0 08:00 ET** | Submit Show HN (title 1). Post the first comment within two minutes. Do **not** ask anyone to upvote or comment ([HN rule](https://news.ycombinator.com/showhn.html)). | Watch for issues/questions; draft replies for the founder; open fix branches for real bugs. |
| **T-0 +2h** | Post the X thread and LinkedIn (link to the repo, not the HN thread, so nothing reads as vote-steering). | Track referrers and stars hourly. |
| **T-0 all day** | Answer every HN comment within ~30 min for the first 6 h. Concede true criticisms plainly; link the trust page and comparison page instead of arguing. | Log every bug, false-verdict report and corpus candidate per week-1-triage.md labels. |
| **T+1** | r/ClaudeAI showcase (after modmail if required). Console.dev email; Cooper Press and Changelog forms. | Patch release prep if any quickstart/install break was reported (SLA: < 48 h). |
| **T+2** | Submit the essay `{{PAPER_URL}}` to HN as a regular (non-Show) submission, only if the Show HN did not already carry it. | Prepare punkpeye PR text with the Glama URL. |
| **T+3** | r/typescript technical post (after modmail). Open the punkpeye PR if Glama is live. | Week-1 triage digest: open issues, SLA status, top questions → FAQ candidates. |
| **T+5** | Reply-only presence in relevant threads (r/ExperiencedDevs template). | Draft a FAQ/docs PR from the week's questions. |
| **T+7** | Write a short, honest "week one" note: what broke, what was learned, numbers with their windows. | Final metrics table; hand week-1-triage back to the standing cadence in GOVERNANCE.md. |

## First 24 hours: comments and issues

- **Every inbound** follows [week-1-triage.md](week-1-triage.md): security < 12 h, broken
  install < 12 h, false verdict < 24 h. A reproducible false GREEN is P0.
- **"How is this different from X?"** — one sentence plus the comparison-page link; if they show a
  concrete scenario where X is better, say so and offer to add it to the page.
- **"Does it actually help agents?"** — "Unknown; the controlled study has not run. Here is what is
  measured and what is not:" + trust page. Never round a pilot into a result.
- **"Is this AI-generated / are the stars real?"** — answer factually; the repo history and CI are
  public. Never solicit or trade stars.
- **Hostile or hype-war threads** — one calm reply, then disengage (week-1-triage.md close rules).
- **Agent role:** draft replies in a scratch file for the founder; never post them.

## Metrics to watch

Snapshot at T-1 and daily through T+7. State every number with its window.

```bash
# Stars and forks (point-in-time)
gh api repos/blueprint-conformance/bce --jq '{stars:.stargazers_count,forks:.forks_count,watchers:.subscribers_count}'
# Views and clones: 14-day window, per-day buckets
gh api repos/blueprint-conformance/bce/traffic/views --jq '.views[] | [.timestamp[:10], .count, .uniques] | @tsv'
gh api repos/blueprint-conformance/bce/traffic/clones --jq '.clones[] | [.timestamp[:10], .count, .uniques] | @tsv'
# Where visitors come from (top 10, 14-day window) and which pages they read
gh api repos/blueprint-conformance/bce/traffic/popular/referrers
gh api repos/blueprint-conformance/bce/traffic/popular/paths
# npm downloads per day
curl -s https://api.npmjs.org/downloads/range/last-week/bce-engine
```

- **Stars/day** — the headline, but a lagging one. Expect a spike on T-0/T-1 and decay; realistic
  base rates for an unamplified tool are in [growth-playbook.md](growth-playbook.md).
- **Referrers** — tells you which channel actually worked. Baseline on 2026-11-30: 18 views / 16
  uniques over 14 days; top referrers a Teams link (2), Google (1), github.com (1).
- **npm downloads — subtract our own CI.** Measured baseline for 2026-11-22 → 2026-11-28 was
  380–2,605 downloads/day, almost all from the project's own CI and release machinery (the team's
  rough planning figure is ~1.5–3.5k/day). Only a sustained rise **above that band** is a signal;
  a single day inside it is noise.
- **Issues and discussions opened by people outside the project**, and **witness rows** in
  ATTESTATIONS.md — the metrics that matter most for this project's credibility.
- **Quickstart failures reported** — any is a P1 regardless of the star count.
