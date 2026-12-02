# Repository maturity checklist — verified 2026-11-30

> **Launch-preparation material.** State verified with `gh api repos/blueprint-conformance/bce`,
> `gh api repos/blueprint-conformance/bce/community/profile`, `gh label list` and `gh issue list` on
> 2026-11-30. **In-repo** items are files an ordinary PR can carry; **Settings** items are GitHub UI
> acts only the founder performs.

| Item | State on 2026-11-30 | Action | Owner |
|---|---|---|---|
| README, LICENSE, CONTRIBUTING, SECURITY, PR template | present (community profile) | none | — |
| Issue templates | present: five forms (`bug`, `feature`, `external-implementation`, `independent-adoption`, `witness-attestation`) plus `config.yml` with security and First Win contact links; blank issues enabled. The community-profile API reports `issue_template: null`, which appears to reflect only legacy Markdown templates — the forms work on the "New issue" page. | none; keep the forms | — |
| CODE_OF_CONDUCT | **missing** (community health 75%) | **Done in this PR:** `CODE_OF_CONDUCT.md` (Contributor Covenant 2.1 adaptation; private reports via the SECURITY.md contact) and a CONTRIBUTING link | agent |
| FUNDING.yml | missing | **Do not add** until a real funding channel exists. A FUNDING file pointing at nothing is a false signal. | founder decision |
| Discussions | **disabled** (`has_discussions: false`) | Decide before T-0. Recommendation: enable with *Q&A* and *Show and tell* categories — launch questions then land somewhere other than issues, keeping the issue tracker for bugs and verdicts. If enabled, add a Discussions contact link to `.github/ISSUE_TEMPLATE/config.yml` in a follow-up PR. | founder (Settings → General → Features) |
| Discord / community chat | none | Recommendation: **no Discord at launch.** One maintainer cannot staff a chat with the week-1 SLA; Discussions is asynchronous and searchable. Revisit when a second maintainer exists (GOVERNANCE.md §"Path to shared maintainership"). | founder decision |
| Topics | 13: `agent-skills`, `ai-agents`, `apache-2-0`, `architecture`, `architecture-as-code`, `blueprint`, `ci`, `claude-code`, `conformance`, `developer-tools`, `github-actions`, `mcp`, `plugin` | Suggested additions that the tree backs today: `typescript`, `python`, `static-analysis`, `ci-cd`, `code-quality`, `mcp-server`. Do **not** add `cursor` / `codex` / other hosts until a documented, tested path exists for each. Twenty topics maximum. | founder (repo page → ⚙ About) |
| Social preview image | not set — GraphQL `usesCustomOpenGraphImage: false` (GitHub's generated card is used) | Upload a 1280×640 PNG derived from the hero (`{{HERO_IMAGE}}` from the hero lane) — every X, LinkedIn, Slack and HN-adjacent unfurl uses it. | founder (Settings → General → Social preview) |
| Description / homepage | set: "Blueprints with Teeth — the blueprint conformance engine: authored architectural intent, enforced in CI." · docs site | Optional: make the first clause say what it does for a stranger, e.g. "Deterministic CI gate that checks agent-written code against your architecture blueprint." | founder |
| Good first issues | 1 labelled (#9, an independent-witness task — valuable, but not a code entry point) | Open 3–5 small, real issues before T-0 so launch visitors have somewhere to start. Candidate drafts below. | founder opens; agent drafts |
| Labels | 26, catalogued in `.github/labels.json`, matching week-1-triage.md | none | — |
| Security features | Dependabot security updates, secret scanning, push protection: enabled | none | — |
| OpenSSF Scorecard badge | no Scorecard workflow, no badge | Recommendation: add `ossf/scorecard-action` (SHA-pinned, `publish_results: true`, read-only token plus `id-token: write` and `security-events: write`) in its own PR, let it run once, read the score, and add the badge **only after** a real result exists. Not done here: it is a new workflow with write permissions and the badge would be empty until it runs. | founder decision, then agent PR |
| Releases | v0.6.4 immutable with six digest-bound assets | none; tick "Publish to Marketplace" on the next release (see distribution-targets.md) | founder |

## Good-first-issue drafts (for the founder to open)

Each is small, real, and verifiable by the existing test suite; none changes policy, release or
normative-format surfaces.

1. **Docs: add a "first ten minutes" FAQ entry for Windows users.** README already carries the
   PowerShell execution-policy note; mirror it into `docs/faq.md` with the `npm.cmd` / `npx.cmd`
   alternative. *Acceptance:* docs-site check passes; FAQ entry links back to README.
2. **Diagnostics: collect three confusing error messages and propose clearer wording** following
   CONTRIBUTING.md §"Violation-message style guide". *Acceptance:* updated messages, snapshot tests
   updated, no exit-code change.
3. **Corpus candidate: propose a missing drift class** with a two-tree repro (conforming + drifted)
   per the `corpus-candidate` label. *Acceptance:* maintainer triage decides whether it joins the
   corpus; the issue itself is the contribution.
4. **Examples: run the monorepo First Win recipe on your own machine and report friction**
   (`examples/first-win/monorepo/`). *Acceptance:* an issue or docs PR naming each confusing step,
   with real output; witness-kit freshness stays green.
