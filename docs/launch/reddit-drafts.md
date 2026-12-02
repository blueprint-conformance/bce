# Reddit drafts

> **DRAFT — not posted.** Founder posts personally, from their own account, one subreddit per day at
> most, and stays in the thread.
>
> **Rule-verification status — read before posting.** On 2026-11-30 Reddit refused automated reads of
> every subreddit's rules (`/about/rules.json` returned 403; `old.reddit.com` redirected), so **none
> of the rule text below is quoted from Reddit itself.** It is summarised from third-party rule
> trackers, cited per row. The founder must open each subreddit's sidebar and rules page while logged
> in on the posting day and confirm the recommendation still holds. If the live rules say no, the
> answer is no.
>
> Reddit-wide guidance points to roughly 90% participation, 10% or less self-promotion, with each
> subreddit's moderators setting the actual rules
> ([redship.io summary](https://redship.io/blog/reddit-self-promotion-rules.md)). A brand-new or
> low-karma account posting a link to its own project is the pattern most likely to be removed.

## Summary

| Subreddit | What the trackers say | Recommendation |
|---|---|---|
| r/programming | Reported: a rule against product promotion / "I made this" demo posts, technical write-ups tolerated; separately reported temporary bans on LLM-related content ([Thread Otter](https://www.threadotter.com/subreddit-rules/programming), [saascity.io](https://saascity.io/where-to-promote-open-source-projects), [Tom's Hardware](https://www.tomshardware.com/tech-industry/artificial-intelligence/the-largest-programming-community-on-reddit-just-banned-all-content-related-to-ai-llms-r-programming-is-prioritizing-only-high-quality-discussions-about-ai)) | **No launch post.** Only the essay (`{{PAPER_URL}}`) as a plain link, if the live rules allow it and the AI-content rule is not in force. |
| r/ExperiencedDevs | Reported: very low tolerance for promotion; ask the moderators first ([Thread Otter](https://www.threadotter.com/subreddit-rules/experienceddevs)) | **Do not post.** Comment, without links unless asked, in existing threads about reviewing agent-written code. |
| r/ClaudeAI | Reported: promotion only with moderator permission or in designated threads; a showcase flair is used ([Thread Otter](https://www.threadotter.com/subreddit-rules/claudeai), [Hive Index](https://thehiveindex.com/communities/r-claudeai/)) | **Best fit.** Modmail first, or post in the designated showcase thread / with the showcase flair the sidebar names. |
| r/typescript | Reported: ask moderators or use designated threads; open-source announcements with technical depth and a clear "open-source" label are common ([Thread Otter](https://www.threadotter.com/subreddit-rules/typescript)) | **Possible.** Modmail first; a technical post with TypeScript examples. |

## r/ClaudeAI — showcase post

**Title:** I built a deterministic CI gate that fails when Claude Code's changes break your
architecture (open source)

**Body:**

Claude Code writes diffs that each look fine. My problem was the sum of them: weeks later a plugin
imported an HTTP client directly, a module crossed a layer boundary, and no single PR had been
"wrong".

bce is an open-source (Apache-2.0) gate for that. You commit a JSON blueprint of your architecture
— components, boundaries, forbidden dependencies — and bce grades the code against it
deterministically. No LLM in the verdict: exit 0 pass, 1 violation (with exact file and line), 2
refuse.

How it fits a Claude Code workflow:

- It ships as a Claude Code plugin: `/plugin marketplace add blueprint-conformance/bce` then
  `/plugin install blueprint@bce`.
- It has 11 read-only MCP tools, so Claude can call `run_gate`, read the RED, fix the source (not
  the policy), and re-run until GREEN.
- Claude can draft a rule (`bce propose` writes it to quarantine), but it cannot approve or land it.
  A human does that.

Try the demo without an account or API key (Node 22+):

    {{INSTALL_CMD}}

Limits, stated up front: TypeScript/JavaScript and Python only today; zero independent witnesses so
far; and no claim that it makes Claude more successful — that study hasn't run.

Repo: https://github.com/blueprint-conformance/bce

I'd love to hear what architectural rule your agent keeps breaking.

## r/typescript — technical post

**Title:** Open-source: enforcing module boundaries in TypeScript with a versioned blueprint and a
three-state CI gate

**Body:**

I've been working on bce, an Apache-2.0 tool that checks a TypeScript/JavaScript codebase against a
committed architecture blueprint. It started because coding agents kept making individually
reasonable changes that crossed boundaries.

What it checks today, from the released `bce-engine@0.6.4`:

- TypeScript/JavaScript AST extraction of framework surfaces (plugins, routes) and direct module
  graphs.
- Rules such as `forbiddenDependency` (e.g. no `axios` from extension code), `requiredDependency`,
  `forbiddenPath`, and bounded dependency paths.
- A RED names the edge and the line:

      forbidden edge extension:greeting.plugin -> axios is present
      at: src/greeting.plugin.ts#L16

Design choices TypeScript folks may care about: three exit codes (0 pass, 1 violation, 2 refusal —
unknowns never pass); a vacuity check (`bce teeth`) that rejects rules no realistic change could
violate; and advisory mode with a shrink-only baseline for existing repos.

If you only need import rules, dependency-cruiser and eslint-plugin-boundaries are mature and may be
all you need — the comparison page says when to pick them:
https://blueprint-conformance.github.io/bce/guides/comparison/

Demo (Node 22+, no account): `{{INSTALL_CMD}}` · Repo: https://github.com/blueprint-conformance/bce

## r/programming — essay link only

**Title:** use the essay's own title (from `{{PAPER_URL}}`), no "I made" framing.

**Link:** `{{PAPER_URL}}`

No body. If asked in comments whether there is code, answer with the repository link.

## r/ExperiencedDevs — comment template (no post)

Use only as a reply in an existing thread about reviewing or governing agent-written code, and only
where it answers the question asked:

> What helped us was making the architecture itself a merge check rather than a review checklist —
> the rules live in a versioned file, CI grades every PR against it, and existing violations sit in
> a baseline that can only shrink. Each agent diff looked fine on its own; the drift only showed up
> in aggregate, so a human reviewer was the wrong place to catch it.

Add a link to the repository only if someone asks what tool, and say you wrote it.
