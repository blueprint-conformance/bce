# Growth playbook — what drove 2026's fastest dev-tool curves, and what transfers

> **Launch-preparation material, not documentation.** Researched 2026-11-30. Every number below is
> labelled **[verified]** (checked first-hand with `gh api`, the HN Algolia API, or the page itself on
> that date) or **[reported]** (a founder's or third party's claim we could not check). Anything
> unlabelled in the "what transfers" section is our inference, and says so.

## The benchmark: Graphify-Labs/graphify

- **[verified]** `gh api repos/Graphify-Labs/graphify` on 2026-11-30: 155,041 stars, 14,925 forks,
  created 2026-04-03, Apache-2.0, 20 topics including `claude-code`, `cursor`, `codex`, `mcp`,
  `skills`, `developer-tools`. The repository began under a personal account and moved to the org.
- **[reported]** The founder's own account
  ([graphify.com/blog/100000-github-stars](https://graphify.com/blog/100000-github-stars), dated
  2026-08-01): v1 was built in a weekend in response to a widely shared post by a prominent AI
  researcher about LLM-built personal knowledge bases; ~4k stars on day 1, ~10k on day 2, 100k at day
  117, #3 on GitHub global trending. Stars came "almost entirely because people we had never met
  posted about it on X."
- **[verified]** Hacker News did **not** drive it. Graphify's own HN submissions scored 2 and 3
  points ([47668188](https://news.ycombinator.com/item?id=47668188),
  [49217306](https://news.ycombinator.com/item?id=49217306)). A competitor's Ask HN on 2026-04-08
  ([47696872](https://news.ycombinator.com/item?id=47696872)) describes the curve as riding that
  post, and a reply raises the question of bot stars — an open question, not a finding.
- **[verified]** README shape: Trendshift and growth-index badges up top, ~10 shields, a one-line
  value proposition, three bullets that pre-empt objections ("fully local", "every edge explained",
  "not a vector index"), a large hero image of **real output on a well-known codebase**, a two-line
  install, one command that produces three concrete files, and 32 translated READMEs.
- **[verified]** Its claims got tested: a skeptical benchmark reached HN on 2026-11-03
  ([50353269](https://news.ycombinator.com/item?id=50353269), "360 trials found no clear gain").

## Three comparable 2026 risers (agent-skills / Claude Code space)

| Repository | Stars / created **[verified 2026-11-30]** | What moved it |
|---|---|---|
| garrytan/gstack | 143,037 / 2026-03-11 | A high-profile founder's X post plus a Product Hunt launch two days later ([reported], [TechCrunch 2026-03-17](https://www.techcrunch.com/2026/03/17/why-garry-tans-claude-code-setup-has-gotten-so-much-love-and-hate/)). HN: 15 points ([47355173](https://news.ycombinator.com/item?id=47355173)) [verified]. |
| addyosmani/agent-skills | 121,379 / 2026-02-15 | An author with a large audience. The **essay** about it hit 376 points / 212 comments on HN on 2026-05-04 ([48015397](https://news.ycombinator.com/item?id=48015397)); the bare repo link got 2 points ([47670950](https://news.ycombinator.com/item?id=47670950)) [verified]. |
| cloudflare/security-audit-skill | 80,141 / 2026-06-18 | A brand's engineering post: 213 points / 38 comments on HN on 2026-09-17 ([49736466](https://news.ycombinator.com/item?id=49736466)) [verified]. The closest analogue to bce: a quality/safety tool for agent output. |

## The levers, ranked by how much they explained

1. **Borrowed attention.** All four of the largest curves rode a famous person or brand. The
   association is verified; how much it caused is inference.
2. **Strangers on X, not HN, for bare repos.** Every bare-repo HN submission we checked scored 2–15
   points. HN worked when the submission was a substantive **essay** or engineering post (376, 213).
3. **Timing into a live conversation.** Graphify shipped within roughly 48 hours of the post it
   answered [reported].
4. **Value from the first command, in seconds, on a famous codebase.** One command, concrete output
   files, a hero image of real output rather than an illustration.
5. **Being findable where agents are discussed.** Topics and README text naming every assistant it
   works with; GitHub search and Trendshift rank on these.
6. **The trending feedback loop.** GitHub Trending → Trendshift badge → ports and spin-offs that
   drew their own traffic (a Rust port reached 48 HN points,
   [50088713](https://news.ycombinator.com/item?id=50088713)) [verified].

## What does not transfer to bce

- **The curve itself.** Six-figure stars in weeks came from celebrity amplification at a hype peak.
  The realistic base rate for an unamplified tool is the competitor in the Ask HN above: about 100
  stars in 10 days. Plan for that, and treat anything more as upside.
- **The instant visual payoff.** Graphify's first run produces a picture. A conformance gate pays
  off when it blocks a bad merge. Our equivalent "picture" is the RED → fix → GREEN pair: an
  agent-written change failing at an exact source line, then passing.
- **Borrowed-name packaging.** "X's setup" or "inspired by X" framing is off-brand for a governance
  tool and trades on someone else's name. Do not do it.
- **Bot-inflated social proof.** A project whose pitch is "a green verdict must mean something"
  cannot afford a star count anyone suspects. Never buy, swap, or solicit stars or upvotes (HN's
  own Show HN guidelines: "Please don't ask friends to upvote or comment").

## What does transfer (our inference from the sourced patterns)

1. **Lead with an essay, not the repo.** The paper/essay from the parallel lane (`{{PAPER_URL}}`) is
   the HN-shaped artifact; the Show HN is the try-it-now artifact. Post them on different days.
2. **Ride the live conversation honestly.** "Agents write plausible diffs that drift the
   architecture" is a conversation already happening; bce's pitch is a concrete answer to it.
3. **One command, real output, a well-known shape.** `bce demo` already prints a RED with the exact
   file and line, then a GREEN. Put that output — not a diagram — in the hero.
4. **Be findable.** Topics already include `claude-code`, `mcp`, `agent-skills`. Add `codex`,
   `cursor` only if and when a working path for them is documented; never a topic we cannot back.
5. **Directories that agents' users browse.** Claude Code plugin directory, MCP Registry, Glama,
   awesome-claude-code — see [distribution-targets.md](distribution-targets.md).
6. **Invite the skeptics in advance.** HN tests claims. bce already publishes its limits (independent
   witnesses: 0; no efficacy claim). Saying so first is the moat, not a weakness.
