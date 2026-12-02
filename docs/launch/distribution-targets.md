# Distribution targets — verified 2026-11-30

> **Nothing here has been submitted, opened or sent.** Every submission is a founder act. Verification
> means: for GitHub repositories, `gh api repos/OWNER/REPO` (stars, last push, archived) plus a read
> of their CONTRIBUTING / templates on 2026-11-30; for websites, an HTTP status from `curl -L` on the
> same day (403 means the site refuses automated clients, not that it is down — open it in a browser).
> Re-read each target's rules on the submission day; they change.
>
> bce's own eligibility facts on 2026-11-30: repository created 2026-08-31 (~91 days old), 3 stars,
> one human contributor, `bce-engine@0.6.4` (pre-1.0), `action.yml` with `branding:` at the root,
> `.claude-plugin/` marketplace present, no `mcpName` in package.json.
>
> Skill and plugin directory listing texts already exist in
> [skill-listing-drafts.md](skill-listing-drafts.md) and the OpenAI dossier in
> [openai-plugin-submission.md](openai-plugin-submission.md); this file does not duplicate them.

## Honesty-fit key

- **fit** — bce honestly belongs in the category as described.
- **stretch** — defensible but adjacent; write the entry narrowly.
- **not yet** — fails a stated bar today; do not submit until it holds.
- **skip** — archived, stale, paid-only, or off-category.

## 1. Awesome lists

| Target | Verified | Rules that matter | Fit |
|---|---|---|---|
| [hesreallyhim/awesome-claude-code](https://github.com/hesreallyhim/awesome-claude-code) | 59,058★, pushed 2026-11-30 | **Issue form only** ([form](https://github.com/hesreallyhim/awesome-claude-code/issues/new?template=recommend-resource.yml), HTTP 200): "Do not open a PR"; recommendations "must be created by human beings", not via the `gh` CLI. Resource must be ≥14 days old with active development, or ≥100 stars. | **fit** (Linting) — founder fills the web form |
| [punkpeye/awesome-mcp-servers](https://github.com/punkpeye/awesome-mcp-servers) | 98,657★, pushed 2026-11-29 | PR to README.md; must include a backlink to the server's [glama.ai](https://glama.ai/mcp/servers) listing; alphabetical; legend emoji (📇 TypeScript, 🏠 local). | **fit** after a Glama listing exists |
| [mehdihadeli/awesome-software-architecture](https://github.com/mehdihadeli/awesome-software-architecture) | 11,850★, pushed 2026-11-25 | PR into the relevant `docs/**.md` page; `- [owner/repo](url) - description`; "Promotional, advertorial … not accepted." | **stretch** — `docs/ai/spec-driven.md` → Libraries; keep the line factual |
| [ComposioHQ/awesome-claude-skills](https://github.com/ComposioHQ/awesome-claude-skills) | 80,626★, pushed 2026-09-18 | PR adding a skill; must "Solve a real problem", "Include examples", "Be tested". | **fit** for the Agent Skill |
| [ligurio/awesome-ci](https://github.com/ligurio/awesome-ci) | 4,190★, pushed 2026-10-06 | Generic flow, no star or age bar. | **stretch** — it lists CI services more than gates |
| [travisvn/awesome-claude-skills](https://github.com/travisvn/awesome-claude-skills) | 15,976★, pushed 2026-04-28 | Skills under 10 stars are "closed automatically". | **not yet** (needs 10★) |
| [sindresorhus/awesome-nodejs](https://github.com/sindresorhus/awesome-nodejs) | 67,673★ | ">30 days old and … at least 100 stars"; "the bar is especially high" for CLI tools. | **not yet** (needs 100★) |
| [analysis-tools-dev/static-analysis](https://github.com/analysis-tools-dev/static-analysis) | 14,932★, pushed 2026-11-23 | Public ≥6 months, ≥20 stars, more than one human contributor (bots excluded); YAML under `data/tools/`; a bot auto-closes failing PRs. | **not yet** — earliest ~2027-03-01, and needs a second human contributor |
| dzharii/awesome-typescript | archived | — | **skip** |
| appcypher/awesome-mcp-servers | archived | — | **skip** |
| joho/awesome-code-review | last push 2024-09 | stale | **skip** |
| e2b-dev/awesome-ai-agents | 31,120★ | lists agents | **skip** — bce is a gate for agents, not an agent |

### Ready entries

**awesome-claude-code (web issue form — founder only):**

- Display Name: `bce`
- Category: `Linting`
- Link: `https://github.com/blueprint-conformance/bce`
- Author Name / Link: the founder's GitHub handle and profile URL
- Description: `Deterministic architecture gate for agent-written code. You commit a versioned blueprint
  (components, boundaries, forbidden dependencies); bce grades TypeScript/JavaScript and Python
  against it and exits 0/1/2, naming the file and line of each violation. Ships as a Claude Code
  plugin with an Agent Skill and 11 read-only MCP tools so Claude can run the gate, fix source on
  RED, and re-run. Policy changes need a human. Apache-2.0.`
- Tick the checklist honestly; it contains a trap box that must stay unchecked — read every line.

**punkpeye/awesome-mcp-servers** (section `📐 Architecture & Design`; insert alphabetically):

```markdown
- [blueprint-conformance/bce](https://github.com/blueprint-conformance/bce) [![blueprint-conformance/bce MCP server](https://glama.ai/mcp/servers/blueprint-conformance/bce/badges/score.svg)](https://glama.ai/mcp/servers/blueprint-conformance/bce) 📇 🏠 - Read-only tools that run a deterministic architecture-conformance gate against a committed blueprint and return the exact violating edge and source line, so an agent can fix code and re-run.
```

- PR title: `Add blueprint-conformance/bce (architecture conformance gate)`
- PR body: `Adds bce, a local stdio MCP server (TypeScript) exposing read-only tools that run an
  architecture-conformance gate and report violations with file and line. Glama listing:
  <glama URL>. Apache-2.0. I am the author.`
- Prerequisite: the Glama listing must exist; replace the badge path with the real Glama slug.

**mehdihadeli/awesome-software-architecture** (`docs/ai/spec-driven.md`, `## Libraries`):

```markdown
- [blueprint-conformance/bce](https://github.com/blueprint-conformance/bce) - Deterministic CI gate that checks agent-written TypeScript/JavaScript and Python code against a versioned architecture blueprint (components, boundaries, forbidden dependencies).
```

- PR title: `Add bce to spec-driven libraries`
- PR body: `Adds bce, an Apache-2.0 tool that enforces a committed architecture blueprint in CI and
  over MCP. Disclosure: I am the author.`

**ComposioHQ/awesome-claude-skills:** submit the `skills/bce/` skill using the listing text in
[skill-listing-drafts.md](skill-listing-drafts.md); PR title `Add bce architecture-conformance skill`.

## 2. Directories and marketplaces

| Target | Verified | How it works | Fit / prerequisite |
|---|---|---|---|
| Claude plugin directory — [claude.ai/directory/manage](https://claude.ai/directory/manage) | 403 (login required) | [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) README: plugins "are now submitted at claude.ai/directory/manage … Pull requests to this repository are not monitored." | **fit** — `.claude-plugin/` exists; listing text in skill-listing-drafts.md |
| MCP Registry — [registry.modelcontextprotocol.io](https://registry.modelcontextprotocol.io/) | 200 | Publish with `mcp-publisher` and a `server.json`; npm ownership is proven by `"mcpName": "io.github.<owner>/<name>"` in package.json. | **fit**, but needs a package.json field in a **future release** — a release decision, not a docs change |
| [Glama MCP directory](https://glama.ai/mcp/servers) | 200 | "Add Server" in the web UI. | **fit** — also unlocks the punkpeye PR |
| [mcp.so](https://mcp.so/submit) | 200 | Free submission by repository URL, reviewed (a paid skip-review tier exists — do not use it). | **fit** |
| [PulseMCP](https://www.pulsemcp.com/submit) | 403 (bot block) | Not verified. | open in a browser first |
| Smithery | 200, submission pages 404 | Site banner reports a change of ownership and service shutdowns on 2026-10-31. | **skip** until a submission path exists |
| GitHub Marketplace (Actions) | [docs](https://docs.github.com/en/actions/sharing-automations/creating-actions/publishing-actions-in-github-marketplace) 200 | Publish a release with "Publish this Action to the GitHub Marketplace" ticked; needs root `action.yml` with name, description, branding — present. | **fit** — founder UI act on the next release; listing must keep the commit-pin guidance |
| OpenAI plugin directory | — | See [openai-plugin-submission.md](openai-plugin-submission.md) (UNSUBMITTED, skills-only). | as that dossier says |
| [Trendshift](https://trendshift.io/) | 200 | Not a submission target; it ranks repositories by observed growth. | n/a — earned, not submitted |

## 3. Newsletters

| Target | Verified | Submission path | Fit |
|---|---|---|---|
| [Console.dev](https://console.dev/selection-criteria) | 200 | "Submit a tool: Email hello@console.dev". The beta section requires "pre 1.0"; "Any GA or stable releases are not eligible" for it. | **fit** — 0.6.4 is pre-1.0 |
| JavaScript Weekly / Node Weekly — [cooperpress.com/submit](https://cooperpress.com/submit) | 200 | One form for all Cooper Press titles; "no guarantee of inclusion". | **fit** — submit once, name both titles |
| [Changelog News](https://changelog.com/news/submit) | 200 | Sign-in; "Submitting your own work is also encouraged"; excludes commercial products. | **fit** (Apache-2.0) |
| Hacker Newsletter | 200 | Curated from HN only; no form. | earned via HN |
| TLDR | `tldr.tech/submit` 404 | No public editorial form found; paid placement only at advertise.tldr.tech. | **skip** unless the founder chooses to pay; label as sponsored if so |
| Pointer.io, Bytes | `/submit` 404 | No submission form found. | **skip** |
| TypeScript Weekly | 200 | No submission form found. | **skip** |

### Ready pitch (Console.dev, Cooper Press, Changelog — ≤ 80 words)

> **bce — a deterministic architecture gate for agent-written code.** Commit a versioned blueprint
> of your components and boundaries; bce grades TypeScript/JavaScript and Python against it in CI
> and exits 0 (pass), 1 (violation, with file and line) or 2 (refusal — unknowns never pass). It
> runs as a CLI, a commit-pinned GitHub Action, and read-only MCP tools for agent loops. Pre-1.0,
> Apache-2.0, no account needed: https://github.com/blueprint-conformance/bce

## Order of operations

1. Claude plugin directory, Glama, mcp.so (no star bar; reviewed by the directory).
2. awesome-claude-code web form (≥14 days old with active development — met).
3. punkpeye PR, once the Glama URL exists.
4. Console.dev email and the Cooper Press / Changelog forms on launch day + 1.
5. MCP Registry and GitHub Marketplace at the next release.
6. Star-gated lists only after the bar is genuinely met: 10★ (travisvn), 100★ (awesome-nodejs),
   6 months + 20★ + a second human contributor (analysis-tools).
