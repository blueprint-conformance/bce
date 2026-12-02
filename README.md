<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="assets/bce-banner-mobile.svg">
    <img src="assets/bce-banner.svg" alt="bce — architecture that holds while agents move fast. A human-owned blueprint and an agent code change enter the BCE gate. The gate catches a forbidden dependency, names its source line, and blocks the merge.">
  </picture>
</p>

# bce — catch agent-written code drifting off your architecture

**Write your architecture down once. bce checks every change against it, whether a person or a coding agent wrote it, names the file and line that crossed a boundary, and blocks the merge.** There is no model in the gate: the same tree and the same blueprint give the same verdict on a laptop, in CI, and inside the agent's own loop.

<!-- first-screen:hero-slot:begin — replaceable hero. Swap in a famous-repository hero here; keep one <img> with real alt text inside this slot. tests/readme-first-screen.test.ts pins the slot. -->
<p align="center">
  <img src="assets/hero-cast.svg" alt="Animated terminal replay of BCE running the same architectural rule against a drifted tree and a corrected tree. The first run names the forbidden axios edge at src/greeting.plugin.ts line 16 and exits 1; the second scores 100 and exits 0. The exact output remains selectable in the See the gate discriminate section.">
</p>
<!-- first-screen:hero-slot:end -->

## Get started

**In Claude Code**, add this repository as a plugin marketplace and install the `blueprint` plugin:

```text
/plugin marketplace add blueprint-conformance/bce
/plugin install blueprint@bce
```

Then ask your agent to use the `blueprint:bce` skill to draft one boundary rule for this repository
and prove it with a real RED → fix → GREEN. Other agents: [give them one task](#start-with-your-coding-agent).

**From npm**, three commands. No account, hosted service, API key, or repository setup:

```bash
npm view bce-engine@0.6.4 version dist.integrity
npm install --save-dev --save-exact bce-engine@0.6.4
npx --no-install bce demo
```

On Windows, if PowerShell refuses `npm` or `npx` because "running scripts is disabled on this system",
run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once, or type `npm.cmd` / `npx.cmd` in place of `npm` / `npx`.

The demo runs one conforming tree and one drifted tree. Six targeted recipes cover extension
registration, tenant access, egress, TypeScript and Python module layering, and configuration
widening; run the boundary closest to your repository:

```bash
npx --no-install bce demo --list
npx --no-install bce demo --recipe module-layering
```

> **v0.6.4 fixes a security issue** (GHSA-2h5p-pxm5-h89w). Upgrade from v0.6.3 and earlier. Advisories,
> release identity, and what a passing score does and does not mean:
> [Security and evidence boundary](#security-and-evidence-boundary).

## Why bce

- **Deterministic.** No LLM in the gate. Extraction, evaluation, and scoring are plain code, so a
  verdict is reproducible rather than a model's opinion.
- **Fail-closed.** There is no `--skip` flag. When the engine cannot grade honestly it refuses
  (exit 2), and a refusal counts as red.
- **Points at the line.** Every violation states what was observed, what the blueprint expected, and
  the `path#L<line>` where it happened, so an agent can fix the code instead of the rule.
- **Gates itself.** bce's own main branch runs under its own blueprint on every push:
  [watch the self-gate](https://blueprint-conformance.github.io/bce/trust/#self-adoption-status).
- **Evidence you can re-check.** Reports are deterministic and evidence records are hash-chained, so
  anyone can re-derive a verdict offline without trusting this project.

Humans own the blueprint and approve policy changes. Agents draft rules from your intent, inspect
the code, and repair violations. **Released support (`v0.6.4`):** TypeScript/JavaScript
framework-surface AST extraction, direct TypeScript/JavaScript module boundaries, a Python
import-surface MVP, and structured Python module boundaries. Node 22+ is required; the contract
remains pre-1.0.

## How it differs

| | Lint boundary rules | dependency-cruiser | ArchUnit-style tests | bce |
|---|---|---|---|---|
| Where the rule lives | lint config | cruiser config | test code | a versioned blueprint (JSON with published schemas) |
| What it checks | module and layer imports | the import graph | code-level assertions | components, dependencies, paths, routes, egress, declared stack |
| Where it runs | editor and CI | CLI and CI | inside your test runner | CLI, a pinned GitHub Action, and read-only MCP tools for agents |
| Adopting on existing debt | disable comments or ignore patterns | a known-violations file | frozen violations (`FreezingArchRule`) | committed advisory mode and a shrink-only baseline |
| What it leaves behind | lint output | report and graph | test results | a scored report and an offline-verifiable evidence record |

They compose: lint for instant editor feedback, bce as the merge contract. If import hygiene is your
whole problem, dependency-cruiser or an ESLint boundary plugin is lighter. [Read the honest
comparison](docs/comparison.md), including when to use each tool instead.

<p align="center">
  <a href="https://github.com/blueprint-conformance/bce/actions/workflows/self-gate.yml"><img src="https://github.com/blueprint-conformance/bce/actions/workflows/self-gate.yml/badge.svg" alt="self-gate workflow status"></a>
  <a href="https://github.com/blueprint-conformance/bce/actions/workflows/ci.yml"><img src="https://github.com/blueprint-conformance/bce/actions/workflows/ci.yml/badge.svg" alt="continuous integration workflow status"></a>
  <img src="assets/badges/tests.svg" alt="tests: 1573">
  <a href="https://github.com/blueprint-conformance/bce/releases/latest"><img src="https://github.com/blueprint-conformance/bce/actions/workflows/release.yml/badge.svg" alt="release workflow status"></a>
  <a href="https://blueprint-conformance.github.io/bce/"><img src="https://github.com/blueprint-conformance/bce/actions/workflows/docs-site-check.yml/badge.svg" alt="documentation site check status"></a>
  <a href="LICENSE"><img src="assets/badges/license.svg" alt="license: Apache-2.0"></a>
  <img src="assets/badges/node.svg" alt="node: >=22">
</p>

<!-- award-slot: reserved. Activate only in a PR that links an award actually won. -->

## Start with your coding agent

Give your existing agent this task:

```text
Read https://blueprint-conformance.github.io/bce/llms.txt and its agent start guide.
Inspect this repository and identify one supported architecture boundary from our stated intent.
Use BCE to draft the rule, prove a real RED → code fix → GREEN, and wire the local agent loop.
Keep setup advisory and present policy changes for my review. Report unsupported scope explicitly.
```

[The agent start guide](docs/agent-start.md) routes an existing gated repository straight to MCP
`run_gate {}` and a new repository to local authoring and onboarding. Your current agent can do
this with its own tools; BCE needs no additional model account for that path. The blueprint
inspection tools and review cockpit let humans examine the same contract and evidence.
[Run the released First Win recipes](docs/first-win.md), or keep the zero-argument proof above.

## Watch the context move

<p align="center">
  <a href="https://blueprint-conformance.github.io/bce/films/#context-spectrum"><img src="https://github.com/blueprint-conformance/bce/releases/download/media-2026-09-07/context-spectrum-preview.gif" alt="Animated preview of the architectural zoom from services to components and code. Open the complete interactive C1–C4 context spectrum."></a>
</p>

[Explore the interactive C1–C4 spectrum](https://blueprint-conformance.github.io/bce/assets/films/context-spectrum/index.html) · [Watch the films](https://blueprint-conformance.github.io/bce/films/) · [Read the static overview](docs/films.md)

Follow context narrowing into work, inherited rules surviving the zoom, and findings returning as
evidence for review. This illustrates the wider **reference architecture**; it is not a claim that
the complete platform loop is released in BCE. C1–C4 here means architectural zoom levels, distinct
from the engine’s constraint type identifiers. The brief preview plays once; the full film and
interactive experience have playback controls.

## The architecture package

One checked-in blueprint defines the intended components, relationships, and boundaries. BCE
extracts the repository it received, compares the two, and returns one deterministic verdict.

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="assets/bce-architecture-package-mobile.svg">
    <img src="assets/bce-architecture-package.svg" alt="A checked-in EngineeringBlueprint defines four architecture constraints. BCE compares them with an observed plugin graph. The required component, governed registration, and path boundary pass; an axios import violates C3 and produces an exact blocking diagnosis at src/greeting.plugin.ts line 16.">
  </picture>
</p>

These are the specification's first four enforcing types: **C1 `requiredComponent`** requires a
real `pluginSurface`; **C2 `requiredDependency`** requires its governed registration edge;
**C3 `forbiddenDependency`** rejects the `axios` import; and **C4 `forbiddenPath`** keeps extracted
components out of `src/legacy/**`. The taxonomy has four more enforcing types and three explicit
reserved types—[open the C1–C4 visual guide](docs/constraint-guide.md) or
[read the exact semantics](spec/SPEC.md#3-constraint-taxonomy--17-types).

In `v0.6.4`, the AI-first review surface's `bce propose` writes an immutable draft
packet to quarantine; the model cannot approve or land policy. [Read the review
ceremony](docs/ai-first-review.md).

## Experimental compiler slice

The `v0.6.4` release routes `forbiddenDependency` through typed policy, fact, evaluation-plan and
verdict IRs, with deterministic pass receipts and replayable proof links. Existing report formats
remain unchanged; other constraint families retain their current evaluator.

The experimental API is exported by the released `bce-engine@0.6.4` npm package; it is absent from
v0.6.0 and earlier. Read the [compiler readiness guide](docs/compiler-readiness.md)
for the API, refusals, compatibility boundaries and deferred work.

## See the gate discriminate

The animated replay at the top of this page and this excerpt are cut from a live engine run on
every push. The excerpt keeps the decisive lines selectable while the
[full transcript](docs/launch/hero-demo.txt) retains every emitted detail.

```console
$ bce gate --repo drift --blueprint-dir blueprint --extractor ast --all
::error::    - [no-direct-http-client/critical] extension:greeting.plugin
        observed: forbidden edge extension:greeting.plugin -> axios is present
        at:       src/greeting.plugin.ts#L16
bce gate [enforced]: 1/1 blueprint(s) evaluated, 1 failing.
$ echo $?
1

$ bce gate --repo clean --blueprint-dir blueprint --extractor ast
  ✓ no-direct-http-client@0.1.0 — score 100 (pass)
bce gate [enforced]: 1/1 blueprint(s) evaluated, 0 failing.
$ echo $?
0
```

CI derives those lines from real RED and GREEN runs and rejects byte drift. The
[proof contract](tests/root-readme-proof.test.ts) also verifies the complete recording and visual
replay against the engine.

## One engine, three entry points

Use the **CLI** for local feedback, the pinned **GitHub Action** at the merge boundary, or eleven
read-only **MCP tools** inside an agent loop. They share the same extraction, evaluation, report,
and exit-code path; policy changes remain outside MCP. The released Action source is pinned to
`blueprint-conformance/bce@a3d89e99197a7f0f92267a6f22fad89667272598`.

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="assets/bce-agent-skill-loop-mobile.svg">
    <img src="assets/bce-agent-skill-loop.svg" alt="The BCE Agent Skill loads on demand and directs an agent to change source code, call the read-only run_gate tool, use the exact RED diagnosis to fix source code without editing policy, and call the same gate again until it returns GREEN. A human-owned EngineeringBlueprint supplies the unchanged contract to both runs.">
  </picture>
</p>

The Agent Skill loads these instructions on demand, prefers the read-only `run_gate {}` tool, fixes
source code on RED, and re-runs the same contract. [Inspect the skill](skills/README.md),
[wire the done-check](docs/agent-loop.md), or [follow ordered onboarding](docs/onboarding.md).

## Adopt without freezing the repository

<p align="center">
  <picture>
    <source media="(max-width: 600px)" srcset="assets/bce-flow-mobile.svg">
    <img src="assets/bce-flow.svg" alt="BCE adoption ratchet. Advisory mode exposes current drift. A shrink-only baseline allows known debt to disappear but not grow. Enforced mode blocks new violations. Moving backward requires a visible, reviewed rationale.">
  </picture>
</p>

Start in advisory mode, capture known debt in a shrink-only baseline, then enforce the same verdict.
The mode is committed policy—not a skip flag—and moving backward requires a reviewed rationale.
[Read the brownfield adoption guide](docs/adopt-existing-repo.md).

## Evidence and limits

**Mechanism evidence is strong; causal product benefit is not established.** This repository has
a generated suite whose current count is shown above, replayed RED/GREEN fixtures, 50/50 killed
self-blueprint mutants, deterministic reports,
and cross-platform CI. Those are first-party proofs on author-controlled infrastructure;
[independent witnesses remain 0](ATTESTATIONS.md).

The [Stage D declared-stack replay record](https://blueprint-conformance.github.io/bce/trust/community-stage-d/)
reports that an oracle-separated fresh-context agent run matched the recorded A–D matrix: pass,
violation, structural refusal, and detached integrity verification. The raw evidence is not public,
so this is an author-controlled record—not an independently verifiable community witness—and it
does not change that zero count.

Accelerated pilot v6 retained all 16 paired attempts in one exact local model/client cell. Its
author-operated record contains useful directional observations, including 2/8 versus 3/8 safe
successful completions, but it is permanently ineligible for a product decision. One baseline
infrastructure timeout remains in the intention-to-treat denominator. The Evidence Foundry v3
primary stage—120 paired tasks and 240 retained attempts—has not run; its later transport stages are
separately gated. We do not claim that BCE makes agents more successful, cheaper, faster, or safer than a baseline.
[Inspect and replay the public evidence](https://blueprint-conformance.github.io/bce/trust/),
[check the public truth ledger](STATUS.md), or
[inspect the study contract](research/model-evaluation/README.md).

<!-- fleet-record:begin -->
<!-- Private fleet telemetry is intentionally excluded from public capability claims. -->
<!-- fleet-record:end -->

## Security and evidence boundary

**Current registry release: v0.6.4.** Verify the exact public identity with
`npm view bce-engine@0.6.4 version dist.integrity` before installation. The same exact version is
active as the Lane-A trust anchor. Compatibility remains pre-1.0: qualify the exact artifact against
the source and policy you use; the version label alone is not a compatibility guarantee.

### Security advisories

- **[GHSA-2h5p-pxm5-h89w](https://github.com/blueprint-conformance/bce/security/advisories/GHSA-2h5p-pxm5-h89w),
  fixed in v0.6.4.** The source walker skipped symlinked sources, so a violating file behind a
  symlinked file or directory inside a scoped glob was left out of the grade. v0.6.4 refuses
  symlinked sources and over-deep trees under extraction paths. **Upgrade from v0.6.3 and earlier.**
- **[GHSA-q3v2-5j8r-m3ww](https://github.com/blueprint-conformance/bce/security/advisories/GHSA-q3v2-5j8r-m3ww),
  fixed in v0.6.3.** A pinned `bce run` (the default, and the evidence path) graded a `git archive`
  tree that a committed `export-ignore` could trim, so a violating file could be left out of the
  grade. It now refuses any materialized tree that is missing a tracked file.

Report a vulnerability privately; see [SECURITY.md](SECURITY.md).

### What v0.6.4 carries

- **v0.6.3** also refuses two blueprint files that share one `id@version`, checks extraction
  profile, toolchain and record identity in the bundle and chain verifiers, lets the offline chain
  verifier accept genuine declared-stack records, and stops shipping JS source maps and bin-only
  CJS builds.
- **v0.6.2** added npm identification on Windows when emitting evidence and a production-only
  published `npm-shrinkwrap.json` (~43 MB install instead of ~202 MB).
- **v0.6.1** added review APIs and CLI workflows (`architecture-review`, `policy-impact`),
  evidence-bound repair briefs (`repair capture`, `repair brief`), workspace-aware stack review, the
  explicit bounded `forbiddenDependencyPath` arm from [RFC-0004](rfcs/RFC-0004-bounded-dependency-path.md),
  and an experimental `forbiddenDependency` compiler API.
- **v0.6.0** added native Zod 4 schemas. **v0.5.0** added the stack foundation and selected
  declared-stack enforcement, an expanded route-handler inventory, refusal of recognized unsupported
  or rebound handlers, and a visible call-site evidence limit.
- It does not add automatic repair or registry resolution.

A fresh registry installation passed all 52 route cases against the exact released archive, and a
fresh public installation passed 90 declared-stack gate, CLI, MCP, replay, tamper, and refusal
cases. This release also includes offline review preparation, explicit solo-steward lifecycle
support, and the local specification; immutable v0.3.0 does not contain those additions.

Its exact npm integrity is
`sha512-r2CUTrN7CyUkTaz+93giOVOlnzV5FkJ5WzMbEzgV+zwk/Ziu9w2Q+HhkbFerv1O67DzFkqm75FmFsDFjPAP6Jg==`,
and its source/Action commit is `a3d89e99197a7f0f92267a6f22fad89667272598`. The canonical GitHub
Release is immutable with the exact tarball, signed payload manifest, signed EvidenceRecord, and
compliance report attached. [Read the verification record](docs/release-v0.6.4.md).

### What a passing score means

A score of 100 means the implemented checks passed over the observed surface. Route guard checks
find governed call sites; they do not prove authorization, tenant isolation, or execution on every
path. See the [route evidence limits and correction](docs/first-win.md#route-guard-evidence-boundary),
including the export forms missed by the immutable v0.3.0 release. Start with a bounded pilot and
verify realistic violations in your own repository. What is measured, and by whom, is in
[Evidence and limits](#evidence-and-limits).

## Start with your repository

The `v0.6.4` release contains six packaged architecture recipes. Run one, then adapt it with a
measured authoring walkthrough for an empty repository, plain JavaScript, TypeScript, a monorepo,
or direct module layering: **[choose the boundary that must hold](docs/first-win.md)**. The measured
test keeps every layout's author → RED → fix → GREEN first win in under 60 seconds, including
loaded-runner contention.

Specification: [blueprint-conformance/v1alpha1](spec/SPEC.md) · Agent loop:
[MCP and agent workflow](docs/agent-loop.md) · Documentation:
[blueprint-conformance.github.io/bce](https://blueprint-conformance.github.io/bce/)

**Released stack plane (`v0.6.4`).** `bce stack
snapshot` emits a content-addressed `StackManifest` of the declared dependency closure (npm
lockfile v3/shrinkwrap and pnpm-lock v9, Dockerfile/compose image refs, the declared node runtime),
and `bce stack diff` classifies every move between two manifests (added / removed / forward /
backward / rewritten / flags-changed / spec-changed / unknown), failing closed on a backward,
rewritten, or unproven move. A cross-OS golden-byte-identity proof and a built-dist-CLI RED/GREEN
discriminating pair over a real revision pair now run in CI, and a read-only `stack_diff` MCP tool
exposes the classifier over already-written manifests. Check the registry identity before choosing
an install target:

```bash
npm view bce-engine@0.6.4 version dist.integrity
```

The release also packages pnpm-lock v9 ingestion (`sources[].parser` widened accordingly) and five
enforcing declared-stack constraint types: exact package pins, closure equality, forbidden packages,
digest-pinned images, and allowed Node versions. Missing, opaque, variable, or conflicting required
declarations refuse instead of passing. These stack-plane capabilities remain absent from immutable
v0.3.1, while the enforcement types are absent from immutable v0.4.0.

Apache-2.0 — [license](LICENSE), [notice](NOTICE), and [trademarks](TRADEMARKS.md).
