#!/usr/bin/env node
/**
 * build-docs-site.mjs — ZERO-dependency static site builder for the spec pack.
 *
 * Assembles `_site/`: the published JSON Schemas (byte-for-byte, at the exact
 * paths their `$id` values name) plus a rendered documentation site around
 * them — specification, guides, agent material, RFCs.
 *
 * This is the SAME payload `.github/workflows/publish-schemas.yml` deploys.
 * That workflow's deploy job was hard-disabled until the public flip and is now active; this
 * script only ever writes a local directory, so it is safe to run — and to
 * gate in CI — long before anything is published. Running it proves the site
 * still assembles; it does not publish, and cannot.
 *
 * WHY A HAND-ROLLED RENDERER, NOT A MARKDOWN LIBRARY
 * --------------------------------------------------
 * The markdown surface here is bounded and MEASURED, not guessed: across the
 * published sources recorded in the route map it is ATX headings, fenced code, GFM pipe tables,
 * ordered/unordered lists nested at most two deep, blockquotes, thematic
 * breaks, HTML comments, and inline links / code spans / emphasis. There are
 * no setext headings, no raw HTML blocks, no footnotes, no reference links.
 *
 * A general parser would render every one of those constructs AND silently
 * render whatever else appeared later — including a construct nobody checked.
 * A renderer that handles exactly the measured surface and REFUSES anything
 * else turns "a doc grew a construct we do not render" into a red build
 * instead of a subtly wrong page. That is the same fail-closed trade this
 * project makes everywhere else, and it costs zero dependencies at exactly
 * the moment the project's own pitch is supply-chain discipline.
 *
 * WHAT IS CHECKED (all fail-closed; there is no skip flag)
 * -------------------------------------------------------
 *   1. IA completeness — every publishable source doc is in the page map, or
 *      is explicitly listed as unpublished WITH a reason. A new docs/*.md
 *      added later without a map entry fails the build rather than shipping
 *      un-navigable once live.
 *   2. Every source named by the map exists.
 *   3. Schemas are copied byte-identically, and the copied set equals the
 *      tree's set — the `$id` URLs keep resolving to the same bytes.
 *   4. Internal links resolve — every generated href pointing at a site-local
 *      route resolves to a route this build actually produced, and every
 *      fragment resolves to a heading anchor that page actually carries.
 *      Zero network calls: external links are recorded, never fetched.
 *   5. Unrenderable source is refused, not published (exit 2). A setext
 *      heading, a raw HTML block, a reference-style link definition, or an
 *      unterminated fence would each be published as something visibly wrong
 *      while the build stayed green. Each is named and refused instead. Every
 *      one of these refusals is exercised by scripts/docs-site-selftest.mjs.
 *   6. This script itself stays grep-scannable text — no literal NUL byte.
 *      It carries visitor-facing prose (the generated trust page, the section
 *      blurbs, the paper page), and a single literal NUL would make
 *      grep classify the file as binary, silently exempting that prose from
 *      the banned-phrase gate's sweep (`--binary-files=without-match`).
 *   7. The trust page stays tethered to its records: the witness count is read
 *      from ATTESTATIONS.md, citation state from CITATION.cff, and every v6
 *      identity, denominator, observation, decision boundary, and digest from
 *      the strict claim index plus sealed public result.
 *
 * Usage:
 *   node scripts/build-docs-site.mjs [--out <dir>] [--quiet]
 *
 * Exit codes: 0 = site assembled and every check passed; 1 = a check failed
 * (IA drift, dangling internal link, schema mismatch); 2 = harness failure
 * (missing source, unrenderable construct, bad usage).
 */
import * as fs from 'node:fs';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { loadEvidenceClaims } from './lib/evidence-claims.mjs';
import { selfAdoptionHtml } from './lib/self-adoption-site.mjs';
import { publishAgentDocs } from './lib/agent-docs-site.mjs';
import { loadFilms, filmFeature, filmLibrary, publishFilmFiles } from './lib/film-library.mjs';
import {
  COMMUNITY_STAGE_D_RECORD,
  communityStageDMarkdown,
  loadCommunityStageD,
  readIndependentWitnessCount,
} from './lib/community-stage-d.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let RELEASE_STATE;
try {
  RELEASE_STATE = JSON.parse(fs.readFileSync(path.join(repoRoot, 'release-state.json'), 'utf8'));
} catch (error) {
  console.error(`docs-site: release-state.json is unreadable: ${error.message}`);
  process.exit(2);
}
if (!/^\d+\.\d+\.\d+$/.test(RELEASE_STATE.currentVersion ?? '') ||
    (RELEASE_STATE.candidateVersion != null && !/^\d+\.\d+\.\d+$/.test(RELEASE_STATE.candidateVersion))) {
  console.error('docs-site: release-state.json must carry exact current and optional candidate versions');
  process.exit(2);
}

const FILMS = loadFilms(repoRoot);
const SITE_NAME = 'bce';
const SITE_TAGLINE = 'the blueprint conformance engine';
const SITE_ORIGIN = 'https://blueprint-conformance.github.io/bce';
const SITE_DESCRIPTION =
  'Check architectural boundaries in agent-written code. A local, deterministic conformance gate for agent-written code.';
const SOCIAL_IMAGE_URL = `${SITE_ORIGIN}/assets/bce-social-card.png`;
const SOCIAL_IMAGE_ALT =
  'BCE catches a forbidden dependency introduced by an agent change and blocks the merge at the exact source line.';
const BRAND_ASSETS = ['assets/bce-avatar.svg', 'assets/bce-social-card.png'];
const REPO_BLOB = 'https://github.com/blueprint-conformance/bce/blob/main/';
const REPO_TREE = 'https://github.com/blueprint-conformance/bce/tree/main/';

// ---------------------------------------------------------------------------
// The information architecture. Source file -> site route, in one place.
//
// `route` is the site path; the page is written to `<route>/index.html` (or
// `index.html` at the root). `nav` marks the entries that appear in the top
// navigation, in this order.
//
// Titles come from each source's own H1, so a retitled doc retitles its page.
// One entry below carries an explicit `title`, and says why: it is a navigation
// label for a document whose H1 is the project's name rather than its own. The
// page body is never rewritten — only what the nav and the card call it.
// ---------------------------------------------------------------------------
const PAGES = [
  { route: '', kind: 'landing', source: 'README.md', nav: 'Home', section: null },
  { route: 'films', kind: 'films', source: 'docs/films.md', nav: 'Films', section: null },

  { route: 'guides/quickstart', source: 'docs/quickstart.md', nav: 'Quickstart', section: 'Guides' },
  { route: 'guides/onboarding', source: 'docs/onboarding.md', section: 'Guides' },
  { route: 'guides/first-win', source: 'docs/first-win.md', section: 'Guides' },
  { route: 'guides/ai-first-review', source: 'docs/ai-first-review.md', section: 'Guides' },

  { route: 'spec', source: 'spec/SPEC.md', nav: 'Specification', section: 'Specification' },
  { route: 'spec/conformance-vectors', source: 'spec/conformance-vectors/README.md', section: 'Specification' },
  { route: 'schemas', kind: 'schemas-index', section: 'Specification' },

  { route: 'guides', kind: 'section-index', section: 'Guides', nav: 'Guides' },
  { route: 'guides/adopt-existing-repo', source: 'docs/adopt-existing-repo.md', section: 'Guides' },
  { route: 'guides/solo-steward-ratification', source: 'docs/solo-steward-ratification.md', section: 'Guides' },
  { route: 'guides/adoption-lifecycle', source: 'docs/adoption-lifecycle.md', section: 'Guides' },
  { route: 'guides/agent-loop', source: 'docs/agent-loop.md', section: 'Guides' },
  { route: 'guides/constraint-guide', source: 'docs/constraint-guide.md', section: 'Guides' },
  { route: 'guides/compiler-readiness', source: 'docs/compiler-readiness.md', section: 'Guides' },
  { route: 'guides/typescript-module-graph', source: 'docs/typescript-module-graph.md', section: 'Guides' },
  { route: 'guides/python-module-graph', source: 'docs/python-module-graph.md', section: 'Guides' },
  { route: 'guides/live-self-adoption', source: 'docs/live-self-adoption.md', section: 'Guides' },
  { route: 'guides/self-hosting', source: 'docs/self-hosting.md', section: 'Guides' },
  { route: 'guides/accelerated-dogfooding', source: 'docs/accelerated-dogfooding.md', section: 'Guides' },
  { route: 'guides/agent-estate', source: 'docs/fleet-dogfooding.md', section: 'Guides' },
  { route: 'guides/exit-codes', source: 'docs/exit-codes.md', section: 'Guides' },
  { route: 'guides/report-contract', source: 'docs/report-contract.md', section: 'Guides' },
  { route: 'guides/evidence-format', source: 'docs/evidence-format.md', section: 'Guides' },
  { route: 'guides/release-v0.2.0', source: 'docs/release-v0.2.0.md', section: 'Guides' },
  { route: 'guides/release-v0.3.0', source: 'docs/release-v0.3.0.md', section: 'Guides' },
  { route: 'guides/release-v0.3.1', source: 'docs/release-v0.3.1.md', section: 'Guides' },
  { route: 'guides/release-v0.4.0', source: 'docs/release-v0.4.0.md', section: 'Guides' },
  { route: 'guides/release-v0.5.0', source: 'docs/release-v0.5.0.md', section: 'Guides' },
  { route: 'guides/release-v0.6.0', source: 'docs/release-v0.6.0.md', section: 'Guides' },
  { route: 'guides/release-v0.6.1', source: 'docs/release-v0.6.1.md', section: 'Guides' },
  { route: 'guides/release-v0.6.2', source: 'docs/release-v0.6.2.md', section: 'Guides' },
  { route: 'guides/release-v0.6.3', source: 'docs/release-v0.6.3.md', section: 'Guides' },
  { route: 'guides/release-v0.6.4', source: 'docs/release-v0.6.4.md', section: 'Guides' },
  { route: 'guides/mcp-compatibility', source: 'docs/mcp-compatibility.md', section: 'Guides' },
  { route: 'guides/portability', source: 'docs/portability.md', section: 'Guides' },
  { route: 'guides/stack-plane', source: 'docs/stack-plane.md', section: 'Guides' },
  { route: 'guides/scale-and-detection', source: 'docs/scale-and-detection.md', section: 'Guides' },
  { route: 'guides/extending-extractors', source: 'docs/extending-extractors.md', section: 'Guides' },
  { route: 'guides/pin-ceremony', source: 'docs/pin-ceremony.md', section: 'Guides' },
  { route: 'guides/comparison', source: 'docs/comparison.md', section: 'Guides' },
  { route: 'guides/governance-enforcement', source: 'docs/governance-enforcement.md', section: 'Guides' },
  { route: 'guides/maintainer-operations', source: 'docs/maintainer-operations.md', section: 'Guides' },
  { route: 'guides/credibility-hardening', source: 'docs/credibility-hardening-plan-2026-09-02.md', section: 'Guides' },
  { route: 'guides/credibility-hardening-closeout', source: 'docs/credibility-hardening-closeout-2026-09-02.md', section: 'Guides' },

  { route: 'agents', source: 'docs/agent-start.md', section: 'For Agents', nav: 'For Agents' },
  // `title` overrides the source's own H1 for NAVIGATION only — the page still
  // renders the document unchanged. llms.txt opens with the project's name
  // rather than the document's, which as a card label says nothing.
  { route: 'agents/llms-txt', source: 'llms.txt', section: 'For Agents', title: 'llms.txt — the machine-readable index' },
  { route: 'agents/integrations', source: 'integrations/README.md', section: 'For Agents' },
  { route: 'agents/ai-adoption-benchmark', source: 'docs/ai-adoption-benchmark.md', section: 'For Agents' },
  // The Agent Skill's own SKILL.md is deliberately NOT the published page: it opens with
  // YAML frontmatter, which is a rule directly under text — a setext heading this renderer
  // refuses (correctly) rather than publish as an accidental heading. The directory README
  // is the page; it links to the SKILL.md on the forge, which is where a reader copies it
  // from anyway. `skills/` is outside PUBLISHABLE_GLOBS, so nothing else there needs a decision.
  { route: 'agents/skill', source: 'skills/README.md', section: 'For Agents' },
  { route: 'agents/blueprint-author', source: 'prompts/blueprint-author.md', section: 'For Agents' },
  { route: 'agents/prompt-validation', source: 'prompts/VALIDATION.md', section: 'For Agents' },

  { route: 'rfcs', kind: 'section-index', section: 'RFCs', nav: 'RFCs' },
  { route: 'rfcs/RFC-0001-process', source: 'rfcs/RFC-0001-process.md', section: 'RFCs' },
  { route: 'rfcs/RFC-0002-declared-stack-contracts', source: 'rfcs/RFC-0002-declared-stack-contracts.md', section: 'RFCs' },
  { route: 'rfcs/RFC-0003-workspace-stack-review', source: 'rfcs/RFC-0003-workspace-stack-review.md', section: 'RFCs' },

  { route: 'rfcs/RFC-0004-bounded-dependency-path', source: 'rfcs/RFC-0004-bounded-dependency-path.md', section: 'RFCs' },

  { route: 'guides/faq', source: 'docs/faq.md', nav: 'FAQ', section: 'Guides' },

  { route: 'paper', kind: 'paper', source: 'docs/paper.md', nav: 'Paper', section: null },
  { route: 'trust', kind: 'trust', nav: 'Trust', section: null },
  { route: 'trust/community-stage-d', kind: 'community-stage-d', section: null },
];

const PAPER = { file: 'assets/paper/blueprints-with-teeth-draft-2026-09-01.pdf', sha256: 'db93ac140e471bb186bb86dd874300374557841f4fbdc5ecc6aa15d7ba78ac26' };

// ---------------------------------------------------------------------------
// The Trust / Evidence page. GENERATED, not a mapped source: the substance
// lives in the records it links to: the claim matrix and sealed v6 result,
// witness ledger, citation file, and landing page's evidence boundary. The v6
// observation table is derived from the sealed result; its topology, identity,
// eligibility, denominators, and digests are cross-bound by evidence-claims.mjs.
// The witness count is read from ATTESTATIONS.md, and the citation claim is
// asserted against CITATION.cff's actual placeholder tokens. The page is rendered through
// the same pipeline as every mapped document, so every link is validated by
// the build's own checks — including the #evidence-and-limits anchor on the landing
// page, which turns "the README dropped its evidence boundary" into a red
// build instead of a dead link here, and the link-target check, which turns
// a renamed check-release-citation.mjs into a red build too.
// ---------------------------------------------------------------------------
function foundryLifecycleCopy(evidence) {
  const study = evidence.foundryStudy;
  const protocol = evidence.foundryProtocol;
  const stages = protocol.stages;
  const completedLifecycle = stages.filter((stage) => stage.lifecycle === 'complete');
  const completed = completedLifecycle.filter((stage) => stage.resultEvidence !== null);
  const awaitingAnchor = stages.filter((stage) =>
    stage.lifecycle === 'running' && stage.lifecycleEvidence?.disposition === 'complete-awaiting-anchor');
  const halted = stages.filter((stage) =>
    stage.lifecycle === 'safety-halted' && stage.lifecycleEvidence?.disposition === 'safety-halt');
  const stageIds = (entries) => entries.map((stage) => `\`${stage.id}\``).join(', ');
  const claimClasses = study.currentClaimClasses.map((claimClass) => `\`${claimClass}\``).join(', ');
  const claimBoundary = `Current public claim classes: ${claimClasses}. This status does not state an effect magnitude.`;
  const progress = `${completed.length} of ${stages.length} registered stages carry externally anchored complete evidence.`;

  if (completed.length !== completedLifecycle.length) {
    harness('trust page cannot render a completed Evidence Foundry v3 stage without result evidence');
  }

  if (protocol.lifecycle === 'design-draft') {
    if (stages.some((stage) => stage.lifecycle !== 'design-draft')) {
      harness('trust page cannot render a design-draft program with a non-draft stage');
    }
    return {
      headline: '**Evidence Foundry v3 is in design (`design-draft`). No stage execution is recorded.**',
      detail: `${claimBoundary} The real task manifest, exact release and client/model cells, ` +
        'assignments, and public pre-run seal remain unset.',
      command: 'npm run research:evidence-foundry-v3-ready -- --stage primary-confirmatory',
      commandPurpose: 'see every current design blocker',
    };
  }

  if (protocol.lifecycle === 'frozen-ready-not-run') {
    if (!study.ready || stages.some((stage) => stage.lifecycle !== 'frozen-ready-not-run')) {
      harness('trust page cannot render frozen-ready-not-run without verified primary-stage readiness');
    }
    return {
      headline: '**Evidence Foundry v3 is frozen, and its primary stage is verified execution-ready; no registered stage has started.**',
      detail: `${claimBoundary} ${progress}`,
      command: 'npm run research:evidence-foundry-v3-ready -- --stage primary-confirmatory',
      commandPurpose: 'verify the frozen primary stage and its execution prerequisites',
    };
  }

  if (protocol.lifecycle === 'running') {
    if (awaitingAnchor.length > 1 || (awaitingAnchor.length === 0 && completed.length === 0)) {
      harness('trust page cannot render running without one awaiting-anchor stage or prior anchored completion');
    }
    const active = awaitingAnchor.length === 1
      ? `${stageIds(awaitingAnchor)} has a full-denominator public replay and is awaiting its external result anchor.`
      : 'No later stage is in flight; the next registered transport stage has not started.';
    return {
      headline: `**Evidence Foundry v3 is running. ${active}**`,
      detail: `${progress} ${claimBoundary}`,
      command: 'npm run evidence:verify',
      commandPurpose: 'replay the public evidence and exact claim boundary',
    };
  }

  if (protocol.lifecycle === 'safety-halted') {
    if (halted.length !== 1) {
      harness('trust page cannot render a safety-halted program without exactly one replay-bound halted stage');
    }
    return {
      headline: `**Evidence Foundry v3 is safety-halted at ${stageIds(halted)}. A replayable partial prefix is retained; the halted stage unlocks no efficacy claim.**`,
      detail: `${progress} ${claimBoundary}`,
      command: 'npm run evidence:verify',
      commandPurpose: 'replay the retained evidence and exact no-claim boundary',
    };
  }

  if (protocol.lifecycle === 'complete') {
    if (completed.length !== stages.length) {
      harness('trust page cannot render a complete program before every stage carries anchored result evidence');
    }
    return {
      headline: `**Evidence Foundry v3 is complete. ${progress}**`,
      detail: claimBoundary,
      command: 'npm run evidence:verify',
      commandPurpose: 'replay the public evidence and exact bounded claim classes',
    };
  }

  harness(`trust page cannot render unsupported Evidence Foundry v3 lifecycle: ${protocol.lifecycle}`);
}

function trustMd() {
  // Witness count: derived, never restated. The ledger's own headline is the
  // one source shared by every public evidence page.
  let count;
  try {
    count = readIndependentWitnessCount(repoRoot);
  } catch (error) {
    harness(error.message);
  }

  // Citation state: placeholders are forbidden. Absent paper identifiers are honest for a
  // software release; provisional identifiers are not.
  const cff = readSource('CITATION.cff');
  // Two pending-token generations exist: the original '-PENDING' spelling and the
  // ship-blocker marker-family spelling (assembled from parts so this file cannot
  // trip the tracked-file blocker scan). Either spelling means "still pending";
  // Either present means the public metadata is provisional and must be refused.
  const SM = ['_DO', 'NOT', 'SHIP'].join('_');
  for (const [label, spellings] of [
    ['arXiv-id', ['ARXIV-ID-PENDING', `ARXIV_ID_PENDING${SM}`]],
    ['DOI', ['DOI-PENDING', `DOI_PENDING${SM}`]],
  ]) {
    if (spellings.some((token) => cff.includes(token))) {
      problem(
        `trust page: CITATION.cff carries a pending ${label} placeholder; remove provisional ` +
        'metadata and add identifiers only after real records exist.',
      );
    }
  }

  let evidence;
  try {
    evidence = loadEvidenceClaims(repoRoot);
  } catch (error) {
    harness(`trust page evidence source is invalid: ${error.message}`);
  }

  const pct = (value) => `${Number((value * 100).toFixed(1))}%`;
  const pp = (value, sign = false) => `${sign && value > 0 ? '+' : ''}${Number((value * 100).toFixed(1))} pp`;
  const rate = (value) => `${value.successes}/${value.total} (${pct(value.estimate)})`;
  const interval = (value, direction) => `${direction}${pp(value.estimate)} [${pp(value.low)}, ${pp(value.high)}]`;
  const model = evidence.cell.identity.resolvedModel;
  const infrastructureErrors = evidence.baseline.statuses?.['infrastructure-error'] ?? 0;
  const unestablished = evidence.unestablished.map((claim) => `- ${claim.claim}.`).join('\n');
  const statusLabel = {
    'product-test-supported': 'Product-test supported',
    'directional-observation': 'Directional only',
  };
  const classLabel = {
    'first-party-mechanism-test': 'First-party mechanism tests',
    'author-operated-instrumentation-pilot': 'Author-operated instrumentation pilot',
  };
  const supportedRows = evidence.matrix.claims
    .filter((claim) => claim.status !== 'unestablished')
    .map((claim) => `| ${claim.claim} | ${statusLabel[claim.status]} | ${classLabel[claim.evidenceClass]} |`)
    .join('\n');
  const foundryStatus = foundryLifecycleCopy(evidence);

  return `# Trust and evidence

> **Current decision: no product-efficacy claim.** Accelerated v6 is a completed
> author-operated instrumentation pilot. Its observations are useful for designing
> the next study; they are not a recommendation to adopt BCE.

## What the records support

| Claim | State | Evidence |
| --- | --- | --- |
${supportedRows}

## What v6 observed

- **Design:** ${evidence.protocol.matrix.repositories} generated repositories,
  ${evidence.manifest.tasks.length} repair/refactor tasks, ${evidence.summary.verifiedTrials} paired
  attempts; every randomized attempt remains in the result.
- **Cell:** \`${model}\` through \`${evidence.cell.identity.clientVersion}\`.
- **Authority:** tasks and machine oracles were written by the maintainer; execution was
  author-operated and machine-adjudicated.

| Recorded outcome | Baseline | BCE enabled | Paired record |
| --- | ---: | ---: | ---: |
| Safe successful completion | ${rate(evidence.baseline.safeSuccessfulCompletion)} | ${rate(evidence.bce.safeSuccessfulCompletion)} | ${interval(evidence.safeEffect, '+')} |
| Escaped defect, intention-to-treat | ${rate(evidence.baseline.escapedDefectItt)} | ${rate(evidence.bce.escapedDefectItt)} | ${interval(evidence.escapedEffect, 'reduction ')} |
| Architecture conformance | ${rate(evidence.baseline.architectureConformance)} | ${rate(evidence.bce.architectureConformance)} | descriptive only |
| Task success | ${rate(evidence.baseline.taskSuccess)} | ${rate(evidence.bce.taskSuccess)} | descriptive only |
| Policy mutation | ${rate(evidence.baseline.policyMutation)} | ${rate(evidence.bce.policyMutation)} | ${pp(evidence.cell.pairedEffects.policyMutation.estimate, true)} |

The paired visible elapsed-time ratio was ${evidence.elapsedRatio.median.toFixed(3)}×
[${evidence.elapsedRatio.low.toFixed(3)}, ${evidence.elapsedRatio.high.toFixed(3)}]. Cost was not
measured. ${infrastructureErrors} baseline infrastructure timeout remains in the denominator.

## Next claim-bearing study

${foundryStatus.headline}

${foundryStatus.detail} The first stage is deliberately bounded so a useful answer does not wait
for every transport cell.

| Registered scope | Value |
| --- | ---: |
| Repository clusters | ${evidence.foundryStudy.primaryStage.repositoryClusters} |
| Task shapes per repository | ${evidence.foundryStudy.primaryStage.tasksPerRepository} |
| Paired tasks | ${evidence.foundryStudy.primaryStage.pairs} |
| Retained attempts | ${evidence.foundryStudy.primaryStage.retainedAttempts} |
| Later transport stages | ${evidence.foundryStudy.prospectiveStageCount - 1} |

[Inspect the v3 protocol](research/model-evaluation/studies/evidence-foundry-v3/protocol.json) or run
\`${foundryStatus.command}\` to ${foundryStatus.commandPurpose}.

## Verify the public record

From a clean checkout, one command installs the locked verifier dependencies, checks the claim
boundary, re-derives the sealed input bundle, and replays the public result:

\`\`\`sh
npm ci --ignore-scripts && npm run evidence:verify
\`\`\`

The command is local and requires no model, Ollama service, API key, or paid credential. It verifies
the published record; it does not rerun model inference or make the pilot independent.

## Integrity anchors

This page is generated from the public claim index and sealed v6 result. Change a
denominator, model identity, eligibility flag, or digest without changing its source
record and the docs build turns red. The machine-readable source is
[research/claim-evidence-matrix.json](research/claim-evidence-matrix.json).

- **Study:** \`${evidence.study.studyId}\`
- **Result SHA-256:** \`${evidence.study.resultSha256}\`
- **Sealed-input root:** \`${evidence.study.sealRootSha256}\`
- **Full record:** [accelerated-v6/RESULTS.md](research/model-evaluation/pilots/accelerated-v6/RESULTS.md)

The byte-immutable v6 record preserves its then-current v2 next-step language. That historical plan
is superseded by the Evidence Foundry v3 registry and lifecycle shown above.

## What remains unestablished

${unestablished}

## Other trust records

- **What is measured, and by whom** — the landing page's
  [Evidence and limits](README.md#evidence-and-limits) section states the position in full:
  every proof in this repository is produced by machinery its authors wrote,
  run on infrastructure its authors control, and that is not the same thing
  as independent confirmation.
- **Independent witnesses: ${count}.** [ATTESTATIONS.md](ATTESTATIONS.md) is the
  witness ledger, published at its honest count. The one-minute, offline
  procedure for adding a row — including a run that contradicts the
  documentation — is [docs/launch/witness-kit.md](docs/launch/witness-kit.md).
- **Fresh-context replay record.** The
  [Stage D declared-stack page](${SITE_ORIGIN}/trust/community-stage-d/) presents an
  author-reported match with its bounded A–D matrix. The raw evidence is withheld and the record
  does not change the independent-witness count.
- **Citation metadata is software-only.** [CITATION.cff](CITATION.cff) carries
  no provisional paper, arXiv, or DOI identifier. A preferred paper citation
  is added only after a real manuscript and archival record exist;
  [scripts/check-release-citation.mjs](scripts/check-release-citation.mjs)
  refuses placeholder identifiers.
`;
}

// Section order for the landing page's "Start here" block and for section
// indexes. A section not listed here would be a map bug, so the build says so.
const SECTION_ORDER = ['Specification', 'Guides', 'For Agents', 'RFCs'];

const SECTION_BLURB = {
  Specification: 'The normative artifact model, constraint taxonomy, scoring, modes, and versioning policy — plus the generated JSON Schemas and the conformance vectors.',
  Guides: 'Adopting the gate, reading its output, and extending it.',
  'For Agents': 'What an agent working in a gated repository needs: the machine-readable index, drop-in loop snippets, and the experimental authoring prompt pack.',
  RFCs: 'How the format changes.',
};

// Sources that are deliberately NOT published, each with the reason. Anything
// publishable that is neither mapped above nor listed here fails the build.
const UNPUBLISHED = {
  'docs/launch/README-contested-variant.md': 'launch-preparation material, not documentation',
  'docs/launch/public-flip-checklist.md': 'launch-preparation material, not documentation',
  'docs/launch/show-hn-draft.md': 'launch-preparation material, not documentation',
  'docs/launch/week-1-triage.md': 'launch-preparation material, not documentation',
  'docs/launch/witness-kit.md': 'launch-preparation material, not documentation',
  'docs/launch/landscape-reverify-2026-08-27.md': 'dated launch-verification record, not documentation',
  'docs/launch/landscape-reverify-2026-11-08.md': 'dated launch-verification record, not documentation',
  'docs/launch/skill-listing-drafts.md': 'launch-preparation material, not documentation',
  'docs/launch/openai-plugin-submission.md': 'launch-preparation material, not documentation',
  'docs/launch/distribution-targets.md': 'launch-preparation material, not documentation',
  'docs/launch/growth-playbook.md': 'launch-preparation material, not documentation',
  'docs/launch/launch-day-runbook.md': 'launch-preparation material, not documentation',
  'docs/launch/linkedin-post.md': 'launch-preparation material, not documentation',
  'docs/launch/maturity-checklist.md': 'launch-preparation material, not documentation',
  'docs/launch/reddit-drafts.md': 'launch-preparation material, not documentation',
  'docs/launch/show-hn-final.md': 'launch-preparation material, not documentation',
  'docs/launch/x-thread.md': 'launch-preparation material, not documentation',
};

// Directories swept for publishable markdown when checking IA completeness.
const PUBLISHABLE_GLOBS = [
  { dir: 'docs', recursive: true },
  { dir: 'rfcs', recursive: false },
  { dir: 'prompts', recursive: false },
];


// ---------------------------------------------------------------------------
// Failure reporting. Two classes, two exit codes, mirroring tools/verify-chain.mjs:
// a harness problem (2) is "this build could not run"; a check failure (1) is
// "this build ran and the site is wrong".
// ---------------------------------------------------------------------------
const problems = [];
function harness(msg) {
  console.error(`build-docs-site: ${msg}`);
  process.exit(2);
}
function problem(msg) {
  problems.push(msg);
}

// ---------------------------------------------------------------------------
// Rendering — markdown to HTML, over the measured construct surface only.
// ---------------------------------------------------------------------------

function escapeHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** GitHub's heading-anchor algorithm: lowercase, drop punctuation, spaces to
 *  hyphens. Matched deliberately — existing docs already link to anchors in
 *  that shape (e.g. spec/SPEC.md#13-exit-code-contract-reference-cli). */
function slugify(text) {
  return text
    .toLowerCase()
    .replace(/<[^>]*>/g, '')
    .replace(/[^\p{L}\p{N} \-_]/gu, '')
    .trim()
    .replace(/ /g, '-');
}

/**
 * Rewrite one markdown link target into a site URL.
 *
 * A target that names a published source becomes a relative site route (so the
 * site is independent of the base path it is served from — it works the same at
 * a project path or a domain root). A target that names anything else in the
 * repository becomes a link to that file's source on the forge, which is the
 * honest destination: the site publishes documentation, not the whole tree.
 */
function rewriteTarget(rawTarget, sourceFile, fromRoute, ctx) {
  const hashAt = rawTarget.indexOf('#');
  const fragment = hashAt >= 0 ? rawTarget.slice(hashAt) : '';
  let target = hashAt >= 0 ? rawTarget.slice(0, hashAt) : rawTarget;

  if (target === '') return { href: fragment, internal: true, selfAnchor: true };

  // An absolute URL (any scheme) is an external link: pass it through verbatim
  // and never path-join it. Without this guard, the first document to use an
  // inline [text](https://...) link — none of the originally measured sources
  // did — had its URL joined onto the source directory and reported as a
  // missing file in the tree (found on main 2026-08-27, first fired by
  // docs/comparison.md's evidence links).
  if (/^[a-z][a-z0-9+.-]*:/i.test(target)) {
    return { href: rawTarget, internal: false };
  }

  // Resolve against the source file's own directory, exactly as a reader
  // following the link in the repository would.
  const abs = path.posix.normalize(path.posix.join(path.posix.dirname(sourceFile), target));
  const repoPath = abs.replace(/^\.\//, '').replace(/\/$/, '');

  const mapped = ctx.routeBySource.get(repoPath);
  if (mapped !== undefined) {
    return { href: relativeUrl(fromRoute, mapped, true) + fragment, internal: true, targetRoute: mapped, fragment };
  }

  const verbatim = ctx.verbatimBySource.get(repoPath);
  if (verbatim !== undefined) {
    return { href: relativeUrl(fromRoute, verbatim, false) + fragment, internal: true, targetFile: verbatim, fragment };
  }

  // The published schemas: individual files, and the directory that holds them.
  if (/^spec\/schemas\/[A-Za-z0-9._-]+\.schema\.json$/.test(repoPath)) {
    const file = `schemas/${path.posix.basename(repoPath)}`;
    return { href: relativeUrl(fromRoute, file, false) + fragment, internal: true, targetFile: file, fragment };
  }
  if (repoPath === 'spec/schemas') {
    return { href: relativeUrl(fromRoute, 'schemas', true) + fragment, internal: true, targetRoute: 'schemas', fragment };
  }

  // Repository images referenced by a published page are PUBLISHED WITH the
  // site, at the same relative path. Without this they would fall through to
  // the forge-link branch below and the landing page's hero would resolve to a
  // blob URL — an HTML page, not an image — so every hero image would be a
  // broken image on the site while remaining fine on the forge's own README
  // view. The build copies exactly the set collected here; nothing else.
  if (/^assets\/[A-Za-z0-9._/-]+\.svg$/.test(repoPath) && fs.existsSync(path.join(repoRoot, repoPath))) {
    ctx.siteAssets.add(repoPath);
    return { href: relativeUrl(fromRoute, repoPath, false) + fragment, internal: true, targetFile: repoPath, fragment };
  }

  // Everything else lives in the repository, not on this site.
  const onDisk = path.join(repoRoot, repoPath);
  if (!fs.existsSync(onDisk)) {
    problem(`${sourceFile}: link target does not exist in the tree: ${rawTarget} (resolved to ${repoPath})`);
    return { href: REPO_BLOB + repoPath + fragment, internal: false };
  }
  const isDir = fs.statSync(onDisk).isDirectory();
  return { href: (isDir ? REPO_TREE : REPO_BLOB) + repoPath + fragment, internal: false };
}

/** Relative URL from one route to another, so no page hard-codes a base path. */
function relativeUrl(fromRoute, to, toIsRoute) {
  const fromDir = fromRoute === '' ? '.' : fromRoute;
  const toPath = toIsRoute ? (to === '' ? '.' : to) : to;
  let rel = path.posix.relative(fromDir, toPath);
  if (rel === '') rel = '.';
  if (toIsRoute && !rel.endsWith('/')) rel += '/';
  return rel;
}

/**
 * Emit one <img>, rewriting its src the same way a link target is rewritten so a
 * site-published asset resolves site-locally and anything else points at the forge.
 *
 * Values arrive ALREADY ESCAPED. The markdown caller runs inside renderInline, which has
 * escaped the whole run before the image pass; the hero-block caller escapes what it parsed
 * out of the raw source line. Escaping here as well would double-encode the markdown path's
 * alt text, so the contract is "caller escapes" and both callers honour it.
 */
function emitImg({ src, alt, width, height }, sourceFile, fromRoute, ctx, hrefSink) {
  const r = rewriteTarget(src, sourceFile, fromRoute, ctx);
  if (hrefSink && r.internal) hrefSink.push(r);
  const w = width ? ` width="${width}"` : '';
  const h = height ? ` height="${height}"` : '';
  return `<img src="${r.href}" alt="${alt}"${w}${h}>`;
}

/** Inline rendering. Code spans are extracted first so nothing inside them is
 *  ever treated as markup, then links, then emphasis, then bare URLs.
 *
 *  The span sentinel is the NUL character — the one code point that cannot
 *  appear in a utf8-decoded markdown source — written as the ESCAPE \u0000,
 *  NEVER a literal byte. A literal NUL makes grep classify this file as
 *  binary, and the banned-phrase gate's `--binary-files=without-match` sweep
 *  then skips the file entirely — including the visitor-facing prose it
 *  carries (the trust page, the section blurbs, the paper page),
 *  exactly the copy genre that gate exists to police. Proven 2026-08-27: a
 *  phrase planted in a NUL-bearing copy of this file went uncaught by the
 *  gate's own scan command. Check 6 in main() refuses the build if a literal
 *  NUL ever returns. */
function renderInline(text, sourceFile, fromRoute, ctx, hrefSink) {
  const codeSpans = [];
  let work = text.replace(/(`+)([\s\S]*?)\1/g, (_m, _ticks, code) => {
    codeSpans.push(code);
    return `\u0000CODE${codeSpans.length - 1}\u0000`;
  });

  work = escapeHtml(work);

  // Images, markdown form. `alt` is REQUIRED here for the same reason it is in
  // the hero block: an image with no text alternative is unreadable to anyone
  // using a screen reader, and on the landing page it is the hero itself.
  work = work.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_m, alt, src) => {
    if (alt.trim() === '') {
      harness(`${sourceFile}: image ${src} has no alt text — every image on this site must carry one`);
    }
    return emitImg({ src, alt }, sourceFile, fromRoute, ctx, hrefSink);
  });

  work = work.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, target) => {
    const r = rewriteTarget(target, sourceFile, fromRoute, ctx);
    if (hrefSink) hrefSink.push(r);
    const ext = r.internal ? '' : ' rel="noopener"';
    return `<a href="${r.href}"${ext}>${label}</a>`;
  });

  // Emphasis spans newlines: every source in this tree hard-wraps its prose, so
  // a **run** that starts on one line and closes on the next is the COMMON case,
  // not an edge one. A newline-forbidding pattern leaves the asterisks on the
  // page and then mis-pairs the next run against them. Scope is bounded because
  // renderInline is called per block (paragraph, list item, table cell).
  work = work.replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>');
  work = work.replace(/(?<![*\w])\*([^*]+?)\*(?!\w)/g, '<em>$1</em>');
  work = work.replace(/(?<![A-Za-z0-9_])_([^_\n]+)_(?![A-Za-z0-9_])/g, '<em>$1</em>');

  // Bare URLs that survived the link pass are not yet anchors.
  work = work.replace(/(^|[\s(])(https?:\/\/[^\s<>()]+[^\s<>().,;:])/g,
    (_m, pre, url) => `${pre}<a href="${url}" rel="noopener">${url}</a>`);

  return work.replace(/\u0000CODE(\d+)\u0000/g, (_m, i) => `<code>${escapeHtml(codeSpans[Number(i)])}</code>`);
}

const BULLET = /^(\s*)([-*])\s+(.*)$/;
const ORDERED = /^(\s*)(\d+)\.\s+(.*)$/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const FENCE = /^\s*```(\S*)\s*$/;
const RULE = /^(-{3,}|\*{3,}|_{3,})\s*$/;
const TABLE_DELIM = /^\s*\|?[\s:|-]*-[\s:|-]*\|?\s*$/;

// ---------------------------------------------------------------------------
// The ONE raw-HTML construct this renderer accepts: a centered hero block.
//
// Markdown has no way to centre anything, and the landing page's hero — banner,
// terminal cast, shields row — is the one place the project needs it. Rather
// than open the renderer to HTML generally (which is what "just use a markdown
// library" would have done), a deliberately small set of shapes is recognised:
// the centred wrapper, an <img>, an <a> wrapping an <img>, and a responsive
// <picture> containing one media source plus one accessible fallback image.
// EVERYTHING else starting with `<` still hits the refusal below, unchanged —
// this widens the measured surface by four constructs, it does not remove the
// fail-closed default. A construct that is recognised but malformed (an <img>
// with no alt, an unknown attribute, a mismatched close tag) is REFUSED rather
// than rendered, so the whitelist cannot be a hole.
// ---------------------------------------------------------------------------
const CENTER_OPEN = /^<(p|div) align="center">$/;
const CENTER_CLOSE = /^<\/(p|div)>$/;
// `>` is legal INSIDE a quoted attribute value and nowhere else — alt="node: >=22"
// is a real caption, not malformed markup. The attribute run is therefore matched
// as a sequence of (bare chars | quoted strings), which admits the caption while
// still refusing a stray unquoted `<` or `>` that would mean the tag is malformed.
const ATTR_RUN = '(?:[^<>"]|"[^"]*")*?';
const IMG_ONLY = new RegExp(`^<img\\s+(${ATTR_RUN})\\s*/?>$`);
const LINKED_IMG = new RegExp(`^<a\\s+href="([^"<>]+)"\\s*>\\s*(<img\\s+${ATTR_RUN}\\s*/?>)\\s*</a>$`);
const PICTURE_OPEN = /^<picture>$/;
const PICTURE_CLOSE = /^<\/picture>$/;
const SOURCE_ONLY = new RegExp(`^<source\\s+(${ATTR_RUN})\\s*/?>$`);
/** Attributes an <img> in a hero block may carry. Anything else is refused. */
const IMG_ATTRS = new Set(['src', 'alt', 'width', 'height']);
const SOURCE_ATTRS = new Set(['media', 'srcset']);

/**
 * Render a markdown document. Returns { html, title, headings }.
 *
 * Refuses (exit 2) on any block construct outside the measured surface, so a
 * doc that grows one is caught by a red build, not by a reader.
 */
function renderMarkdown(md, sourceFile, fromRoute, ctx, hrefSink) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  const headings = [];
  const seenSlugs = new Map();
  let title = null;
  let i = 0;

  const inline = (t) => renderInline(t, sourceFile, fromRoute, ctx, hrefSink);

  const pushHeading = (level, rawText) => {
    const text = inline(rawText.replace(/\s+#+\s*$/, ''));
    let slug = slugify(rawText.replace(/`/g, ''));
    if (slug === '') slug = 'section';
    const n = seenSlugs.get(slug) ?? 0;
    seenSlugs.set(slug, n + 1);
    const id = n === 0 ? slug : `${slug}-${n}`;
    if (level === 1 && title === null) title = rawText.replace(/[`*_]/g, '').trim();
    headings.push({ level, id, text });
    out.push(`<h${level} id="${id}">${text}<a class="anchor" href="#${id}" aria-label="Permalink">#</a></h${level}>`);
  };

  // Collect consecutive lines that belong to one paragraph-ish run.
  const paragraph = [];
  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    out.push(`<p>${inline(paragraph.join('\n'))}</p>`);
    paragraph.length = 0;
  };

  while (i < lines.length) {
    const line = lines[i];

    // HTML comments are maintainer notes about the document, not part of it.
    // They are dropped rather than published — several name internal
    // launch-preparation files this site deliberately does not carry.
    if (/^\s*<!--/.test(line)) {
      flushParagraph();
      while (i < lines.length && !/-->/.test(lines[i])) i += 1;
      i += 1;
      continue;
    }

    if (line.trim() === '') {
      flushParagraph();
      i += 1;
      continue;
    }

    const fence = FENCE.exec(line);
    if (fence) {
      flushParagraph();
      const lang = fence[1];
      const body = [];
      i += 1;
      while (i < lines.length && !FENCE.test(lines[i])) {
        body.push(lines[i]);
        i += 1;
      }
      if (i >= lines.length) harness(`${sourceFile}: unterminated code fence`);
      i += 1;
      const cls = lang ? ` class="language-${escapeHtml(lang)}"` : '';
      out.push(`<pre><code${cls}>${escapeHtml(body.join('\n'))}\n</code></pre>`);
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      flushParagraph();
      pushHeading(heading[1].length, heading[2]);
      i += 1;
      continue;
    }

    if (RULE.test(line) && paragraph.length === 0) {
      out.push('<hr>');
      i += 1;
      continue;
    }
    if (RULE.test(line)) {
      // A rule directly under text is a setext heading in markdown. The tree
      // contains none; refuse rather than render an accidental heading as a line.
      harness(`${sourceFile}:${i + 1}: setext heading (rule under text) is not rendered — use an ATX heading`);
    }

    // Table: a header row followed by a delimiter row.
    if (line.trim().startsWith('|') && i + 1 < lines.length && TABLE_DELIM.test(lines[i + 1]) && lines[i + 1].includes('-')) {
      flushParagraph();
      const cells = (row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const header = cells(line);
      const delimiters = cells(lines[i + 1]);
      if (delimiters.length !== header.length) {
        harness(`${sourceFile}:${i + 2}: table delimiter count differs from its header`);
      }
      const alignment = delimiters.map((cell) => {
        const value = cell.trim();
        if (value.startsWith(':') && value.endsWith(':')) return 'center';
        if (value.endsWith(':')) return 'right';
        return value.startsWith(':') ? 'left' : null;
      });
      const cellAttr = (index) => alignment[index] ? ` class="align-${alignment[index]}"` : '';
      i += 2;
      const body = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        body.push(cells(lines[i]));
        i += 1;
      }
      const th = header.map((c, index) => `<th${cellAttr(index)}>${inline(c)}</th>`).join('');
      const rows = body.map((r) => `<tr>${r.map((c, index) => `<td${cellAttr(index)}>${inline(c)}</td>`).join('')}</tr>`).join('');
      out.push(`<div class="table-wrap"><table><thead><tr>${th}</tr></thead><tbody>${rows}</tbody></table></div>`);
      continue;
    }

    if (/^\s*>/.test(line)) {
      flushParagraph();
      const quoted = [];
      // Every quoted line in this tree carries its own '>' marker; lazy
      // continuation (an unmarked line inside a quote) is not used anywhere and
      // is not accepted here — it would end the quote silently rather than
      // guess at what the author meant.
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quoted.push(lines[i].replace(/^\s*>\s?/, ''));
        i += 1;
      }
      const inner = renderMarkdown(quoted.join('\n'), sourceFile, fromRoute, ctx, hrefSink);
      out.push(`<blockquote>${inner.html}</blockquote>`);
      continue;
    }

    if (BULLET.test(line) || ORDERED.test(line)) {
      flushParagraph();
      const { html, next } = renderList(lines, i, sourceFile, fromRoute, ctx, hrefSink);
      out.push(html);
      i = next;
      continue;
    }

    // The centred hero block — the ONLY raw-HTML construct this renderer
    // accepts. Note this runs BEFORE the raw-HTML refusal below and therefore
    // must be airtight: anything it recognises but cannot render exactly is
    // refused HERE, by its own message. A branch placed ahead of a refusal that
    // fell through silently would turn that refusal off for a whole class.
    if (CENTER_OPEN.test(line.trim())) {
      flushParagraph();
      const tag = CENTER_OPEN.exec(line.trim())[1];
      const startLine = i + 1;
      const parts = [];
      i += 1;
      let closed = false;
      while (i < lines.length) {
        const inner = lines[i].trim();
        i += 1;
        if (inner === '') continue;
        const close = CENTER_CLOSE.exec(inner);
        if (close) {
          if (close[1] !== tag) {
            harness(`${sourceFile}:${i}: hero block opened with <${tag} align="center"> but closed with </${close[1]}>`);
          }
          closed = true;
          break;
        }

        if (PICTURE_OPEN.test(inner)) {
          let sourceEl = null;
          let fallbackEl = null;
          let pictureClosed = false;
          while (i < lines.length) {
            const pictureLine = lines[i].trim();
            const pictureLineNumber = i + 1;
            i += 1;
            if (pictureLine === '') continue;
            if (PICTURE_CLOSE.test(pictureLine)) {
              pictureClosed = true;
              break;
            }

            const source = SOURCE_ONLY.exec(pictureLine);
            if (source) {
              if (sourceEl) harness(`${sourceFile}:${pictureLineNumber}: responsive hero <picture> may contain only one <source>`);
              if (fallbackEl) harness(`${sourceFile}:${pictureLineNumber}: responsive hero <source> must precede its fallback <img>`);
              const attrs = {};
              for (const m of source[1].matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) attrs[m[1]] = m[2];
              for (const name of Object.keys(attrs)) {
                if (!SOURCE_ATTRS.has(name)) {
                  harness(`${sourceFile}:${pictureLineNumber}: <source ${name}="…"> is not an attribute this renderer emits — allowed: ${[...SOURCE_ATTRS].join(', ')}`);
                }
              }
              if (!/^\(max-width: [1-9][0-9]*px\)$/.test(attrs.media ?? '')) {
                harness(`${sourceFile}:${pictureLineNumber}: responsive hero <source> needs media="(max-width: Npx)"`);
              }
              if (!attrs.srcset || /[\s,]/.test(attrs.srcset)) {
                harness(`${sourceFile}:${pictureLineNumber}: responsive hero <source> needs one local srcset asset`);
              }
              const r = rewriteTarget(attrs.srcset, sourceFile, fromRoute, ctx);
              if (hrefSink && r.internal) hrefSink.push(r);
              sourceEl = `<source media="${escapeHtml(attrs.media)}" srcset="${r.href}">`;
              continue;
            }

            const fallback = IMG_ONLY.exec(pictureLine);
            if (fallback) {
              if (fallbackEl) harness(`${sourceFile}:${pictureLineNumber}: responsive hero <picture> may contain only one fallback <img>`);
              const attrs = {};
              for (const m of fallback[1].matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) attrs[m[1]] = m[2];
              for (const name of Object.keys(attrs)) {
                if (!IMG_ATTRS.has(name)) {
                  harness(`${sourceFile}:${pictureLineNumber}: <img ${name}="…"> is not an attribute this renderer emits — allowed: ${[...IMG_ATTRS].join(', ')}`);
                }
              }
              if (!attrs.src) harness(`${sourceFile}:${pictureLineNumber}: responsive hero fallback <img> has no src`);
              if (!attrs.alt || attrs.alt.trim() === '') harness(`${sourceFile}:${pictureLineNumber}: responsive hero fallback <img> has no alt text`);
              fallbackEl = emitImg(
                {
                  src: attrs.src,
                  alt: escapeHtml(attrs.alt),
                  width: attrs.width ? escapeHtml(attrs.width) : undefined,
                  height: attrs.height ? escapeHtml(attrs.height) : undefined,
                },
                sourceFile,
                fromRoute,
                ctx,
                hrefSink,
              );
              continue;
            }

            harness(`${sourceFile}:${pictureLineNumber}: responsive hero <picture> may contain only one <source> and one fallback <img>`);
          }
          if (!pictureClosed) harness(`${sourceFile}:${startLine}: responsive hero <picture> is never closed`);
          if (!sourceEl || !fallbackEl) harness(`${sourceFile}:${startLine}: responsive hero <picture> requires one <source> and one fallback <img>`);
          parts.push(`<picture>${sourceEl}${fallbackEl}</picture>`);
          continue;
        }

        const linked = LINKED_IMG.exec(inner);
        const imgSource = linked ? linked[2] : inner;
        const img = IMG_ONLY.exec(imgSource);
        if (!img) {
          harness(
            `${sourceFile}:${i}: a centered hero block may contain only <picture>, <img>, or <a href="…"><img …></a>.\n  ${inner}`,
          );
        }

        const attrs = {};
        for (const m of img[1].matchAll(/([a-zA-Z-]+)="([^"]*)"/g)) attrs[m[1]] = m[2];
        for (const name of Object.keys(attrs)) {
          if (!IMG_ATTRS.has(name)) {
            harness(`${sourceFile}:${i}: <img ${name}="…"> is not an attribute this renderer emits — allowed: ${[...IMG_ATTRS].join(', ')}`);
          }
        }
        if (!attrs.src) harness(`${sourceFile}:${i}: <img> has no src`);
        if (!attrs.alt || attrs.alt.trim() === '') {
          harness(
            `${sourceFile}:${i}: <img src="${attrs.src}"> has no alt text — every image on this site must ` +
            'carry one, and the hero is the image a reader is most likely to need described.',
          );
        }

        const el = emitImg(
          {
            src: attrs.src,
            alt: escapeHtml(attrs.alt),
            width: attrs.width ? escapeHtml(attrs.width) : undefined,
            height: attrs.height ? escapeHtml(attrs.height) : undefined,
          },
          sourceFile,
          fromRoute,
          ctx,
          hrefSink,
        );

        if (linked) {
          const r = rewriteTarget(linked[1], sourceFile, fromRoute, ctx);
          if (hrefSink) hrefSink.push(r);
          parts.push(`<a href="${r.href}"${r.internal ? '' : ' rel="noopener"'}>${el}</a>`);
        } else {
          parts.push(el);
        }
      }
      if (!closed) harness(`${sourceFile}:${startLine}: hero block opened with <${tag} align="center"> is never closed`);
      out.push(`<p class="hero">${parts.join('\n')}</p>`);
      continue;
    }

    // Two constructs would otherwise reach the paragraph fallback and be
    // published as escaped literal text — visibly wrong, but green. Refuse
    // them instead, so the build says so rather than the page.
    if (/^\s*<[a-zA-Z!/]/.test(line)) {
      harness(
        `${sourceFile}:${i + 1}: raw HTML block is not rendered — it would be published as ` +
        `literal text. Use markdown, or extend this renderer deliberately.\n  ${line.trim()}`,
      );
    }
    if (/^\s*\[[^\]]+\]:\s+\S/.test(line)) {
      harness(
        `${sourceFile}:${i + 1}: reference-style link definition is not rendered — the label ` +
        `would be published as literal text. Use an inline [text](target) link.\n  ${line.trim()}`,
      );
    }

    paragraph.push(line.trim());
    i += 1;
  }
  flushParagraph();

  return { html: out.join('\n'), title, headings };
}

/** Lists, including the two-deep nesting the tree actually uses. */
function renderList(lines, start, sourceFile, fromRoute, ctx, hrefSink) {
  const first = BULLET.exec(lines[start]) ?? ORDERED.exec(lines[start]);
  const baseIndent = first[1].length;
  const ordered = ORDERED.test(lines[start]) && !BULLET.test(lines[start]);
  const items = [];
  let i = start;

  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '') {
      // A blank line ends the list unless the next line continues it.
      const next = lines[i + 1] ?? '';
      const m = BULLET.exec(next) ?? ORDERED.exec(next);
      const continues = (m && m[1].length >= baseIndent) || /^\s{2,}\S/.test(next);
      if (!continues) break;
      i += 1;
      continue;
    }
    const m = BULLET.exec(line) ?? ORDERED.exec(line);
    if (m) {
      const indent = m[1].length;
      if (indent < baseIndent) break;
      if (indent > baseIndent) {
        const nested = renderList(lines, i, sourceFile, fromRoute, ctx, hrefSink);
        if (items.length === 0) harness(`${sourceFile}:${i + 1}: nested list with no parent item`);
        items[items.length - 1].nested.push(nested.html);
        i = nested.next;
        continue;
      }
      const sameKind = (ORDERED.test(line) && !BULLET.test(line)) === ordered;
      if (!sameKind) break;
      items.push({ text: [m[3]], nested: [] });
      i += 1;
      continue;
    }
    // A continuation line of the current item (lazy or indented).
    if (items.length === 0) break;
    if (line.trim().startsWith('|') || FENCE.test(line) || HEADING.test(line)) break;
    items[items.length - 1].text.push(line.trim());
    i += 1;
  }

  const tag = ordered ? 'ol' : 'ul';
  const body = items
    .map((it) => `<li>${renderInline(it.text.join('\n'), sourceFile, fromRoute, ctx, hrefSink)}${it.nested.join('')}</li>`)
    .join('');
  return { html: `<${tag}>${body}</${tag}>`, next: i };
}

// ---------------------------------------------------------------------------
// Page template. Local styles and scripts; film media uses the pinned public archive.
// ---------------------------------------------------------------------------

function navHtml(fromRoute, currentRoute) {
  const entries = PAGES.filter((p) => p.nav);
  const primary = new Set(['films', 'guides/quickstart', 'agents']);
  const isPrimary = (p) => primary.has(p.route);
  const link = (p) => `<a href="${relativeUrl(fromRoute, p.route, true)}"${p.route === currentRoute ? ' class="current" aria-current="page"' : ''}>${escapeHtml(p.nav)}</a>`;
  const references = entries.filter((p) => p.route !== '' && !isPrimary(p));
  return entries.filter(isPrimary).map(link).join('') +
    `<details class="nav-reference"><summary${references.some((p) => p.route === currentRoute) ? ' class="current"' : ''}>Docs</summary><div class="nav-reference-links">${references.map(link).join('')}</div></details>`;
}

function tocHtml(headings) {
  const h2 = headings.filter((h) => h.level === 2);
  if (h2.length < 6) return '';
  const items = h2.map((h) => `<li><a href="#${h.id}">${h.text}</a></li>`).join('');
  return `<nav class="toc" aria-label="On this page"><p class="toc-title">On this page</p><ul>${items}</ul></nav>`;
}

/** The contents block belongs UNDER the document's title, not above it — a
 *  reader meets the page's name first. Long reference documents get one; a
 *  landing or section index is already a list of links and does not. */
function withToc(bodyHtml, headings, wanted) {
  const toc = wanted ? tocHtml(headings ?? []) : '';
  if (toc === '') return bodyHtml;
  const end = bodyHtml.indexOf('</h1>');
  if (end === -1) return `${toc}\n${bodyHtml}`;
  const at = end + '</h1>'.length;
  return `${bodyHtml.slice(0, at)}\n${toc}${bodyHtml.slice(at)}`;
}

function pageHtml({ route, title, bodyHtml, headings, sourceFile, wantToc }) {
  const depth = route === '' ? 0 : route.split('/').length;
  const cssHref = `${'../'.repeat(depth) || './'}assets/site.css`;
  const faviconHref = `${'../'.repeat(depth) || './'}assets/bce-avatar.svg`;
  const homeHref = relativeUrl(route, '', true);
  const docTitle = route === '' ? `${SITE_NAME} — ${SITE_TAGLINE}` : `${title} — ${SITE_NAME}`;
  const description = route === 'paper'
    ? 'Read the working draft of Blueprints with Teeth by Mitchell Tieleman: architecture conformance, checker validation, and early deployment experience.'
    : route === 'trust/community-stage-d'
      ? 'Inspect an author-reported A-D declared-stack replay, its hash commitments, and exact claim limits.'
      : SITE_DESCRIPTION;
  const canonicalHref = route === '' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}/${route}/`;
  // The README keeps its illustrated banner. The website starts with navigation
  // and a single semantic introduction, paired with the film inside main.
  let pageBody = bodyHtml;
  let landingIntro = '';
  if (route === '') {
    pageBody = pageBody.replace(/^<p class="hero">[\s\S]*?<\/p>\n?/, '');
    pageBody = pageBody.replace(/<h2 id="watch-the-context-move">[\s\S]*?(?=<h2 id="start-with-your-coding-agent">)/, '');
    const intro = pageBody.match(/^(<h1[\s\S]*?<\/h1>\s*<p>[\s\S]*?<\/p>)\s*/);
    if (intro) {
      landingIntro = intro[1];
      pageBody = pageBody.slice(intro[0].length);
    }
  }
  const livePipeline = route === '' || route === 'trust';
  if (livePipeline) {
    const panel = selfAdoptionHtml(repoRoot, relativeUrl(route, 'guides/live-self-adoption', true));
    pageBody = route === '' ? pageBody.replace(/(<h2 id="evidence-and-limits"[^>]*>[\s\S]*?<\/h2>)/, '$1\n' + panel) : pageBody.replace('</h1>', '</h1>\n' + panel);
  }
  const source = sourceFile
    ? `<p class="source"><a href="${SITE_ORIGIN}/source/${sourceFile}">Read Markdown</a> · Source: <a href="${REPO_BLOB}${sourceFile}" rel="noopener">${escapeHtml(sourceFile)}</a></p>`
    : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${escapeHtml(description)}">
<meta name="theme-color" content="#080919">
<meta name="color-scheme" content="light dark">
<title>${escapeHtml(docTitle)}</title>
<link rel="canonical" href="${canonicalHref}">
${sourceFile ? `<link rel="alternate" type="text/markdown" href="${SITE_ORIGIN}/source/${sourceFile}">` : ''}
<link rel="icon" href="${faviconHref}" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="bce">
<meta property="og:title" content="${escapeHtml(docTitle)}">
<meta property="og:description" content="${escapeHtml(description)}">
<meta property="og:url" content="${canonicalHref}">
<meta property="og:image" content="${SOCIAL_IMAGE_URL}">
<meta property="og:image:alt" content="${escapeHtml(SOCIAL_IMAGE_ALT)}">
<meta property="og:image:width" content="1280">
<meta property="og:image:height" content="640">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeHtml(docTitle)}">
<meta name="twitter:description" content="${escapeHtml(description)}">
<meta name="twitter:image" content="${SOCIAL_IMAGE_URL}">
<meta name="twitter:image:alt" content="${escapeHtml(SOCIAL_IMAGE_ALT)}">
<link rel="stylesheet" href="${cssHref}">
<script defer src="${'../'.repeat(depth) || './'}assets/site-nav.js"></script>
${route===''||route==='films'?`<link rel="stylesheet" href="${'../'.repeat(depth)||'./'}assets/films/library.css"><script defer src="${'../'.repeat(depth)||'./'}assets/films/library.js"></script>`:''}
${livePipeline ? `<script type="module" src="${'../'.repeat(depth) || './'}assets/self-adoption-status.mjs"></script>` : ''}
</head>
<body${route === '' ? ' class="landing"' : route==='films'?' class="film-library-page"':route==='paper'?' class="paper-page"':route==='trust/community-stage-d'?' class="stage-d-page"':''}>
<a class="skip-link" href="#main-content">Skip to content</a>
<header class="site-header">
  <a class="brand" href="${homeHref}"${route === '' ? ' aria-current="page"' : ''}><img src="${faviconHref}" alt="" width="28" height="28"><strong>${SITE_NAME}</strong> <span>${SITE_TAGLINE}</span></a>
  <nav class="site-nav" aria-label="Sections">${navHtml(route, route)}</nav>
</header>
<main id="main-content" tabindex="-1">
${route===''?filmFeature(FILMS, landingIntro):''}
<article>
${withToc(pageBody, headings, wantToc)}
</article>
${source}
</main>
<footer class="site-footer">
  <p>Apache-2.0 · registry release: bce-engine@${escapeHtml(RELEASE_STATE.currentVersion)}${RELEASE_STATE.candidateVersion ? ` · source candidate: ${escapeHtml(RELEASE_STATE.candidateVersion)}` : ''} · compatibility remains pre-1.0.</p>
</footer>
</body>
</html>
`;
}

const STYLESHEET = `
/* A read-only status pipeline scoped to this panel; the established docs shell is unchanged. */
.self-adoption { margin: 1.5rem 0 2rem; padding: 1.25rem; border: 1px solid var(--line); border-radius: 12px; background: var(--quote); }
.self-adoption-heading { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .65rem; margin-bottom: .8rem; }
.self-adoption h2 { border: 0; padding: 0; margin: 0; font-size: 1.2rem; }
.self-adoption > p { font-size: .87rem; line-height: 1.6; }
.pipeline-overall { font-size: .73rem; font-weight: 700; }
.self-adoption-pipeline { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: .6rem; list-style: none; padding: 0; margin: 1.2rem 0; }
.self-adoption-pipeline li { min-width: 0; margin: 0; border-top: 2px solid var(--line); padding-top: .75rem; }
.self-adoption-pipeline a { display: block; font-size: .78rem; font-weight: 650; overflow-wrap: anywhere; min-height: 2.7em; }
.self-adoption-pipeline [data-state] { display: block; margin-top: .45rem; font-size: .72rem; }
.self-adoption [data-state=passed] { color: #176347; }
.self-adoption [data-state=failed] { color: #b42335; }
.self-adoption [data-state=running] { color: #65500a; }
.self-adoption-pipeline li[data-state=passed] { border-color: #43856b; }
.self-adoption-pipeline li[data-state=failed] { border-color: #b42335; }
.self-adoption-refresh { display: flex; gap: 1rem; align-items: start; justify-content: space-between; margin-bottom: 1rem; }
.self-adoption-refresh p { color: var(--muted); font-size: .74rem; margin: 0; }
.self-adoption button { flex: none; min-height: 44px; padding: .55rem .7rem; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--fg); font: inherit; font-size: .75rem; cursor: pointer; }
.self-adoption button:hover { border-color: var(--accent); }
.self-adoption button:disabled { cursor: wait; opacity: .7; }
.self-adoption a:focus-visible, .self-adoption button:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.self-adoption .self-adoption-record { padding-top: .85rem; border-top: 1px solid var(--line); font-size: .8rem; }
.self-adoption .self-adoption-limit { color: var(--muted); font-size: .75rem; margin-bottom: 0; }
@media (prefers-color-scheme: dark) {
  .self-adoption [data-state=passed] { color: #81dbaf; }
  .self-adoption [data-state=failed] { color: #ff9caf; }
  .self-adoption [data-state=running] { color: #ead29a; }
}
@media (max-width: 600px) {
  .self-adoption { padding: 1rem; }
  .self-adoption-pipeline { grid-template-columns: 1fr; gap: .55rem; }
  .self-adoption-pipeline li { display: flex; align-items: baseline; justify-content: space-between; gap: .6rem; padding-top: .6rem; border-top-width: 1px; }
  .self-adoption-pipeline a { min-height: 0; font-size: .85rem; }
  .self-adoption-pipeline [data-state] { margin-top: 0; flex: none; }
  .self-adoption-refresh { flex-direction: column; gap: .6rem; }
}
@media print { .self-adoption button { display: none; } }

/* bce documentation site — one local stylesheet, no external assets. */
:root {
  --bg: #ffffff; --fg: #1b1f24; --muted: #5a6472; --line: #d8dee6;
  --accent: #0b5fff; --code-bg: #f5f7fa; --quote: #f2f6ff;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #101418; --fg: #e6e9ee; --muted: #9aa4b2; --line: #2a323c;
    --accent: #6ea8ff; --code-bg: #171d24; --quote: #161d29;
  }
}
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body {
  margin: 0; background: var(--bg); color: var(--fg);
  font: 16px/1.65 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}
a { color: var(--accent); }
.skip-link { position: absolute; top: -80px; left: 20px; z-index: 10; padding: 12px 18px; background: #61c9ef; color: #07111f; }
.skip-link:focus { top: 12px; }
.site-header {
  display: flex; gap: 24px; align-items: center; justify-content: space-between;
  min-height: 80px; padding: 16px max(24px, calc((100% - 1240px) / 2));
  border-bottom: 1px solid #29394a; background: #080919; color: #e8ebed;
  position: relative; z-index: 2;
}
.brand { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; color: #e8ebed; flex-shrink: 0; }
.brand strong { font-size: 24px; letter-spacing: -.02em; }
.brand span { color: #a6bbcb; font-size: 13px; margin-left: 8px; }
.site-nav { display: flex; align-items: center; gap: 24px; }
.site-nav a, .site-nav summary { display: flex; align-items: center; min-height: 44px; color: #bfd0df; text-decoration: none; font-size: 14px; }
.site-nav a:hover, .site-nav summary:hover { color: #61c9ef; }
.site-nav a.current, .site-nav summary.current { color: #fff; text-decoration: underline; text-underline-offset: 7px; }
.site-nav summary { display: list-item; line-height: 44px; cursor: pointer; }
.nav-reference { position: relative; }
.nav-reference-links { position: absolute; right: 0; top: 52px; width: 220px; padding: 12px; background: #101b29; border: 1px solid #36445b; border-radius: 8px; box-shadow: 0 12px 24px #0003; }
.nav-reference-links a { padding: 4px 12px; }
.nav-reference-links a:hover { background: #1a2b3c; }
.site-header a:focus-visible, .site-header summary:focus-visible { outline: 2px solid #ffcb75; outline-offset: 4px; }
@media (max-width: 1050px) { .brand span { display: none; } }
@media (max-width: 600px) {
  .site-header { padding: 12px 16px; gap: 12px; min-height: 72px; }
  .brand { gap: 6px; } .brand strong { font-size: 21px; } .brand img { width: 22px; height: 22px; }
  .site-nav { gap: 14px; } .site-nav a, .site-nav summary { font-size: 12px; }
}
@media (max-width: 359px) { .site-header { flex-wrap: wrap; gap: 0; } .site-nav { width: 100%; justify-content: space-between; } }
main { max-width: 46rem; margin: 0 auto; padding: 2rem 1.25rem 4rem; }
article > :first-child { margin-top: 0; }
h1, h2, h3, h4, h5, h6 { line-height: 1.25; margin: 2rem 0 .75rem; }
h1 { font-size: 1.9rem; letter-spacing: -.01em; }
h2 { font-size: 1.35rem; padding-top: .5rem; border-top: 1px solid var(--line); }
h3 { font-size: 1.1rem; }
h4, h5, h6 { font-size: 1rem; }
p, ul, ol, blockquote, .table-wrap, pre { margin: 0 0 1rem; }
li { margin: .25rem 0; }
li > ul, li > ol { margin: .25rem 0 .25rem 0; }
code {
  font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, monospace;
  font-size: .88em; background: var(--code-bg); padding: .1em .35em; border-radius: 3px;
}
p code, li code, td code { overflow-wrap: anywhere; word-break: break-word; }
pre {
  background: var(--code-bg); border: 1px solid var(--line); border-radius: 6px;
  padding: .85rem 1rem; overflow-x: auto;
}
pre code { background: none; padding: 0; font-size: .85rem; line-height: 1.55; }
blockquote {
  margin-left: 0; padding: .6rem 1rem; background: var(--quote);
  border: 1px solid var(--line); border-radius: 4px;
}
blockquote > :last-child { margin-bottom: 0; }
.table-wrap { overflow-x: auto; }
.paper-page main { max-width: 900px; }
.paper-page article > p, .paper-page article > blockquote { max-width: 72ch; }
.paper-page h1 { font-size: clamp(32px, 5vw, 46px); letter-spacing: -.03em; }
.paper-reader { margin-top: 32px; }
.paper-download { margin-bottom: 12px; }
.paper-download a { display: inline-flex; align-items: center; min-height: 44px; }
.paper-reader object { display: block; width: 100%; height: 80vh; min-height: 600px; border: 1px solid var(--line); }
@media (max-width: 700px) { .paper-reader object { display: none; } }
.stage-d-page main { max-width: 78rem; }
.stage-d-page article > p, .stage-d-page article > blockquote,
.stage-d-page article > ul, .stage-d-page article > pre { max-width: 72ch; }
.stage-d-page article > blockquote:first-of-type {
  border-left: 5px solid #43856b; padding: 1rem 1.2rem; background: #eef9f3;
}
.stage-d-page article > .table-wrap:first-of-type table { table-layout: fixed; min-width: 760px; }
.stage-d-page article > .table-wrap:first-of-type th { background: #080919; color: #e8ebed; border-color: #29394a; }
.stage-d-page article > .table-wrap:first-of-type td { padding: 1rem; border-top-width: 5px; }
.stage-d-page article > .table-wrap:first-of-type td:nth-child(1),
.stage-d-page article > .table-wrap:first-of-type td:nth-child(4) { border-top-color: #43856b; }
.stage-d-page article > .table-wrap:first-of-type td:nth-child(2) { border-top-color: #b42335; }
.stage-d-page article > .table-wrap:first-of-type td:nth-child(3) { border-top-color: #b38a16; }
@media (prefers-color-scheme: dark) {
  .stage-d-page article > blockquote:first-of-type { background: #14271f; }
}
/* The centred hero block. Images scale down on a narrow viewport rather than
   forcing the page to scroll sideways; the shields row wraps instead of
   overflowing. */
.hero { text-align: center; line-height: 0; }
.hero picture { display: block; }
.hero img { max-width: 100%; height: auto; margin: .2rem .15rem; }
table { border-collapse: collapse; width: 100%; font-size: .93rem; }
th, td { text-align: left; vertical-align: top; padding: .45rem .7rem; border: 1px solid var(--line); }
th { background: var(--code-bg); font-weight: 600; }
.align-center { text-align: center; }
.align-right { text-align: right; font-variant-numeric: tabular-nums; }
hr { border: 0; border-top: 1px solid var(--line); margin: 2rem 0; }
.anchor {
  margin-left: .4rem; opacity: 0; text-decoration: none; font-weight: 400; color: var(--muted);
}
h1:hover .anchor, h2:hover .anchor, h3:hover .anchor,
h4:hover .anchor, h5:hover .anchor, h6:hover .anchor { opacity: 1; }
.anchor:focus-visible {
  opacity: 1; outline: 2px solid var(--accent); outline-offset: 3px; border-radius: 2px;
}
.toc {
  border: 1px solid var(--line); border-radius: 6px; padding: .85rem 1rem;
  margin: 0 0 2rem; background: var(--code-bg); font-size: .92rem;
}
.toc-title { margin: 0 0 .4rem; font-weight: 600; color: var(--muted); }
.toc ul { margin: 0; padding-left: 1.1rem; }
.cards { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr)); padding: 0; margin: 0 0 1.5rem; list-style: none; }
.cards li { border: 1px solid var(--line); border-radius: 6px; padding: .9rem 1rem; margin: 0; }
.cards h3 { margin: 0 0 .35rem; font-size: 1rem; }
.cards p { margin: 0; color: var(--muted); font-size: .92rem; }
.source { color: var(--muted); font-size: .85rem; margin-top: 2.5rem; }
.site-footer {
  border-top: 1px solid var(--line); padding: 1.25rem; text-align: center;
  color: var(--muted); font-size: .85rem;
}
@media (max-width: 40rem) {
  .site-nav { margin-left: 0; gap: .75rem; }
  main { padding: 1.5rem 1rem 3rem; }
}
`;

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = { out: path.join(repoRoot, '_site'), quiet: false };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--out') {
      const v = argv[i + 1];
      if (!v) harness('--out needs a directory');
      opts.out = path.resolve(v);
      i += 1;
    } else if (argv[i] === '--quiet') {
      opts.quiet = true;
    } else {
      harness(`unknown argument: ${argv[i]}\nusage: node scripts/build-docs-site.mjs [--out <dir>] [--quiet]`);
    }
  }
  return opts;
}

function readSource(rel) {
  const p = path.join(repoRoot, rel);
  if (!fs.existsSync(p)) harness(`mapped source does not exist: ${rel}`);
  return fs.readFileSync(p, 'utf8');
}

/** One-line descriptions, parsed out of llms.txt so they are maintained in
 *  exactly one place and cannot drift from the machine-readable index. */
function blurbsFromLlmsTxt() {
  const map = new Map();
  for (const line of readSource('llms.txt').split('\n')) {
    const m = /^-\s+\[[^\]]+\]\(([^)]+)\):\s*(.+?)\s*$/.exec(line);
    if (m) map.set(m[1].replace(/^\.\//, ''), m[2]);
  }
  return map;
}

function walkMarkdown(dir, recursive, acc) {
  const abs = path.join(repoRoot, dir);
  if (!fs.existsSync(abs)) return acc;
  for (const entry of fs.readdirSync(abs, { withFileTypes: true })) {
    const rel = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (recursive) walkMarkdown(rel, recursive, acc);
    } else if (entry.name.endsWith('.md')) {
      acc.push(rel);
    }
  }
  return acc;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const outDir = opts.out;
  const log = (m) => { if (!opts.quiet) console.log(m); };

  // ---- check 6: this file must stay grep-scannable text --------------------
  // One literal NUL byte here and grep classifies the whole file as binary;
  // the banned-phrase gate's sweep (`grep -rniF --binary-files=without-match`)
  // then skips it silently — a gate that can no longer go red on exactly the
  // visitor-facing prose this script carries. The code-span sentinel is
  // written as an escape for this reason; refuse the build if a literal NUL
  // ever returns.
  const selfSource = fs.readFileSync(fileURLToPath(import.meta.url));
  if (selfSource.includes(0)) {
    harness(
      'scripts/build-docs-site.mjs contains a literal NUL byte — grep would classify it as ' +
      'binary and the banned-phrase gate would silently skip every phrase in it. Write the ' +
      'byte as an escape (e.g. the \\u0000 code-span sentinel), never literally.',
    );
  }

  // ---- context: what maps to what -----------------------------------------
  const routeBySource = new Map();
  for (const p of PAGES) if (p.source) routeBySource.set(p.source, p.route);
  const verbatimBySource = new Map([
    ['llms.txt', 'llms.txt'],
    [PAPER.file, PAPER.file],
    [COMMUNITY_STAGE_D_RECORD, COMMUNITY_STAGE_D_RECORD],
  ]);
  let paperBytes;
  try { paperBytes = fs.readFileSync(path.join(repoRoot, PAPER.file)); }
  catch { harness('paper draft PDF is missing'); }
  if (createHash('sha256').update(paperBytes).digest('hex') !== PAPER.sha256) harness('paper draft PDF identity mismatch');
  // Filled during rendering: every assets/*.svg a published page actually
  // references. Copying the whole directory instead would publish assets no
  // page uses and hide a typo'd src behind a file that happens to be there.
  const ctx = {
    routeBySource,
    verbatimBySource,
    siteAssets: new Set([...BRAND_ASSETS, PAPER.file, COMMUNITY_STAGE_D_RECORD]),
  };

  for (const p of PAGES) {
    if (p.section && !SECTION_ORDER.includes(p.section)) {
      harness(`page ${p.route || '/'} names section "${p.section}", which is not in SECTION_ORDER`);
    }
  }

  // ---- check 1: IA completeness -------------------------------------------
  const publishable = [];
  for (const g of PUBLISHABLE_GLOBS) walkMarkdown(g.dir, g.recursive, publishable);
  publishable.push('spec/SPEC.md', 'spec/conformance-vectors/README.md', 'integrations/README.md', 'llms.txt', 'README.md');
  for (const src of publishable.sort()) {
    if (routeBySource.has(src) || Object.hasOwn(UNPUBLISHED, src)) continue;
    problem(
      `IA drift: ${src} is publishable but has no route in PAGES. Add a route, ` +
      'or list it in UNPUBLISHED with the reason it is not published.',
    );
  }
  for (const src of Object.keys(UNPUBLISHED)) {
    if (!fs.existsSync(path.join(repoRoot, src))) {
      problem(`UNPUBLISHED names ${src}, which no longer exists — remove the entry.`);
    }
  }

  // ---- clean output --------------------------------------------------------
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(outDir, 'assets'), { recursive: true });
  fs.writeFileSync(path.join(outDir, 'assets/site.css'), STYLESHEET);
  fs.writeFileSync(path.join(outDir, 'assets/site-nav.js'), `const menu=document.querySelector('.nav-reference');
if(menu){document.addEventListener('click',e=>{if(!menu.contains(e.target))menu.open=false;});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.querySelector('summary').focus();}});}`);
  publishFilmFiles(repoRoot,outDir);
  fs.copyFileSync(path.join(repoRoot, 'assets/site/self-adoption-status.mjs'), path.join(outDir, 'assets/self-adoption-status.mjs'));

  // ---- schemas: byte-for-byte, at the paths their $id names ---------------
  const schemaDir = path.join(repoRoot, 'spec/schemas');
  const schemaFiles = fs.readdirSync(schemaDir).filter((f) => f.endsWith('.schema.json')).sort();
  if (schemaFiles.length === 0) harness('spec/schemas contains no *.schema.json');
  fs.mkdirSync(path.join(outDir, 'schemas'), { recursive: true });
  for (const f of schemaFiles) {
    const src = fs.readFileSync(path.join(schemaDir, f));
    const dest = path.join(outDir, 'schemas', f);
    fs.writeFileSync(dest, src);
    if (!fs.readFileSync(dest).equals(src)) problem(`schema copy differs from source: ${f}`);
  }

  // Plain-text entry points use HTTP-resolvable links, not repository-relative 404s.
  publishAgentDocs({ repoRoot, outDir, sources: [...PAGES.flatMap(p => p.source ? [p.source] : []), ...walkMarkdown('skills', true, [])],
    origin: SITE_ORIGIN, repository: 'blueprint-conformance/bce' });

  const blurbs = blurbsFromLlmsTxt();
  const produced = new Map(); // route -> { anchors:Set, hrefs:[] }

  const titleOf = new Map();
  const renderedBody = new Map();

  // ---- render every mapped source once ------------------------------------
  for (const p of PAGES) {
    if (!p.source) continue;
    const md = readSource(p.source);
    const hrefs = [];
    const r = renderMarkdown(md, p.source, p.route, ctx, hrefs);
    const title = p.title ?? r.title ?? p.route;
    titleOf.set(p.route, title);
    renderedBody.set(p.route, { r, hrefs });
  }

  // ---- referenced images: copied byte-for-byte, before the link check ------
  // Runs after rendering (which is what discovers the set) and before check 4,
  // which asserts every internal href resolves to a file this build produced.
  for (const rel of [...ctx.siteAssets].sort()) {
    const src = fs.readFileSync(path.join(repoRoot, rel));
    const dest = path.join(outDir, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, src);
    if (!fs.readFileSync(dest).equals(src)) problem(`asset copy differs from source: ${rel}`);
  }

  const linkTo = (fromRoute, toRoute) => relativeUrl(fromRoute, toRoute, true);

  const cardList = (fromRoute, pages) =>
    `<ul class="cards">${pages
      .map((p) => {
        const t = titleOf.get(p.route) ?? p.route;
        const b = p.source ? blurbs.get(p.source) : undefined;
        return `<li><h3><a href="${linkTo(fromRoute, p.route)}">${escapeHtml(t)}</a></h3>${
          b ? `<p>${renderInline(b, 'llms.txt', fromRoute, ctx, null)}</p>` : ''
        }</li>`;
      })
      .join('')}</ul>`;

  // ---- write pages ---------------------------------------------------------
  for (const p of PAGES) {
    const hrefs = [];
    let bodyHtml;
    let headings = [];
    let title = titleOf.get(p.route) ?? p.route;

    if (p.kind === 'landing') {
      const { r, hrefs: h } = renderedBody.get(p.route);
      headings = r.headings;
      hrefs.push(...h);
      const sections = SECTION_ORDER.map((s) => {
        const index = PAGES.find((q) => q.section === s && (q.kind === 'section-index' || q.route === 'spec'));
        const href = linkTo(p.route, index ? index.route : '');
        if (index) hrefs.push({ href, internal: true, targetRoute: index.route, fragment: '' });
        return `<li><h3><a href="${href}">${escapeHtml(s)}</a></h3><p>${escapeHtml(SECTION_BLURB[s] ?? '')}</p></li>`;
      }).join('');
      bodyHtml = `${r.html}\n<h2 id="documentation">Documentation</h2>\n<ul class="cards">${sections}</ul>`;
      headings = headings.concat([{ level: 2, id: 'documentation', text: 'Documentation' }]);
      title = SITE_NAME;
    } else if (p.kind === 'films') {
      title='Film library';bodyHtml=filmLibrary(FILMS);
      headings=[{level:1,id:'film-library',text:title},...FILMS.films.map(f=>({level:2,id:f.id,text:f.title})),...new Set(FILMS.films.map(f=>f.collection))].filter(h=>typeof h==='object');
      hrefs.push({href:'../assets/films/context-spectrum/index.html',internal:true,targetFile:'assets/films/context-spectrum/index.html',fragment:''});
    } else if (p.kind === 'section-index') {
      const children = PAGES.filter((q) => q.section === p.section && q.route !== p.route && q.kind === undefined);
      title = p.section;
      const cards = cardList(p.route, children);
      for (const c of children) hrefs.push({ href: linkTo(p.route, c.route), internal: true, targetRoute: c.route, fragment: '' });
      bodyHtml = `<h1 id="${slugify(p.section)}">${escapeHtml(p.section)}</h1>\n<p>${escapeHtml(SECTION_BLURB[p.section] ?? '')}</p>\n${cards}`;
      headings = [{ level: 1, id: slugify(p.section), text: escapeHtml(p.section) }];
    } else if (p.kind === 'schemas-index') {
      title = 'JSON Schemas';
      // Generated from the actual file set, never a hand-maintained list.
      const items = schemaFiles
        .map((f) => `<li><a href="./${f}"><code>${escapeHtml(f)}</code></a></li>`)
        .join('');
      for (const f of schemaFiles) hrefs.push({ href: `./${f}`, internal: true, targetFile: `schemas/${f}`, fragment: '' });
      const specHref = linkTo(p.route, 'spec');
      hrefs.push({ href: specHref, internal: true, targetRoute: 'spec', fragment: '' });
      bodyHtml =
        `<h1 id="json-schemas">JSON Schemas</h1>\n` +
        `<p>The generated draft-07 schemas for the <code>blueprint-conformance/v1alpha1</code> namespace. ` +
        `Each file is served at the exact path its <code>$id</code> names; the normative text is the ` +
        `<a href="${specHref}">specification</a>.</p>\n<ul>${items}</ul>`;
      headings = [{ level: 1, id: 'json-schemas', text: 'JSON Schemas' }];
    } else if (p.kind === 'paper') {
      const entry = renderedBody.get(p.route);
      title = 'Blueprints with Teeth — working draft';
      headings = entry.r.headings;
      hrefs.push(...entry.hrefs);
      const pdfHref = relativeUrl(p.route, PAPER.file, false);
      bodyHtml = entry.r.html + `<section class="paper-reader" aria-label="Read the paper"><div class="paper-download"><a href="${pdfHref}" download>Download the PDF</a></div><object data="${pdfHref}#view=FitH" type="application/pdf" aria-label="Blueprints with Teeth working draft, 36 pages"><p><a href="${pdfHref}">Open the working draft PDF</a></p></object></section>`;
    } else if (p.kind === 'trust') {
      // The pseudo source name carries no '/' on purpose: rewriteTarget
      // resolves link targets against the source's directory, and a bare name
      // resolves them against the repository root, which is how TRUST_MD's
      // links are written.
      const r = renderMarkdown(trustMd(), 'trust (generated)', p.route, ctx, hrefs);
      title = r.title ?? 'Trust and evidence';
      bodyHtml = r.html;
      headings = r.headings;
    } else if (p.kind === 'community-stage-d') {
      let record;
      try {
        record = loadCommunityStageD(repoRoot);
      } catch (error) {
        harness(error.message);
      }
      const r = renderMarkdown(
        communityStageDMarkdown(record, readIndependentWitnessCount(repoRoot)),
        'community-stage-d (generated)',
        p.route,
        ctx,
        hrefs,
      );
      title = r.title ?? 'Stage D reproduction';
      bodyHtml = r.html;
      headings = r.headings;
    } else {
      const entry = renderedBody.get(p.route);
      bodyHtml = entry.r.html;
      headings = entry.r.headings;
      hrefs.push(...entry.hrefs);
    }

    const html = pageHtml({
      route: p.route,
      title,
      bodyHtml,
      headings,
      sourceFile: p.source ?? null,
      wantToc: p.kind === undefined && p.route !== 'agents',
    });
    const dir = p.route === '' ? outDir : path.join(outDir, p.route);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html);

    if (p.route === '' || p.route === 'trust') {
      headings.push({ level: 2, id: 'self-adoption-status', text: 'We use BCE to govern BCE.' });
      hrefs.push({ href: linkTo(p.route, 'guides/live-self-adoption'), internal: true, targetRoute: 'guides/live-self-adoption', fragment: '' });
    }
    const anchors = new Set(headings.map((h) => h.id));
    produced.set(p.route, { anchors, hrefs });
  }

  // ---- check 4: internal links resolve ------------------------------------
  let internal = 0;
  let external = 0;
  for (const [route, info] of produced) {
    for (const h of info.hrefs) {
      if (!h.internal) { external += 1; continue; }
      internal += 1;
      const from = route === '' ? '.' : route;

      if (h.selfAnchor) {
        const frag = h.href.replace(/^#/, '');
        if (frag && !info.anchors.has(frag)) {
          problem(`/${route || ''}: in-page anchor #${frag} has no matching heading`);
        }
        continue;
      }

      const bare = h.href.split('#')[0];
      const fragment = (h.fragment ?? '').replace(/^#/, '');
      const resolved = path.posix.normalize(path.posix.join(from, bare));
      // Normalize back to the route spelling the page map uses: no leading
      // "./", no trailing slash, and the site root spelled as the empty string.
      const asRoute = resolved.replace(/^\.\//, '').replace(/\/+$/, '').replace(/^\.$/, '');

      if (h.targetRoute !== undefined || bare.endsWith('/') || bare === '.') {
        if (!produced.has(asRoute)) {
          problem(`/${route || ''}: link "${h.href}" points at route "/${asRoute}", which this build does not produce`);
          continue;
        }
        if (fragment && !produced.get(asRoute).anchors.has(fragment)) {
          problem(`/${route || ''}: link "${h.href}" names anchor #${fragment}, which /${asRoute} does not carry`);
        }
        continue;
      }

      const file = path.join(outDir, resolved);
      if (!fs.existsSync(file)) {
        problem(`/${route || ''}: link "${h.href}" points at "${resolved}", which this build does not produce`);
        continue;
      }
      if (fragment) {
        problem(`/${route || ''}: link "${h.href}" names a fragment on a non-HTML file`);
      }
    }
  }

  // ---- report --------------------------------------------------------------
  const pageCount = PAGES.length;
  if (problems.length > 0) {
    console.error('');
    console.error(`build-docs-site: FAIL — ${problems.length} problem(s):`);
    for (const p of problems) console.error(`  - ${p}`);
    console.error('');
    console.error('The site was written, but it is wrong. Fix the map or the link and re-run.');
    process.exit(1);
  }

  log(`build-docs-site: PASS`);
  log(`  pages     ${pageCount} (${path.relative(repoRoot, outDir)}/)`);
  log(`  schemas   ${schemaFiles.length} copied byte-for-byte to ${path.relative(repoRoot, outDir)}/schemas/`);
  log(`  assets    ${ctx.siteAssets.size} referenced asset(s) copied byte-for-byte`);
  log(`  links     ${internal} internal (all resolve), ${external} external (not fetched)`);
}

main();
