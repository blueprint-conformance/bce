# Show HN — final text (v0.6.4)

> **DRAFT — not posted.** Founder-owned. Refreshes [show-hn-draft.md](show-hn-draft.md) to the
> v0.6.4 tree as of 2026-11-30; that file keeps the pre-post checklist the release-claims gate
> binds. Re-check every number on the posting morning against README.md, STATUS.md and
> ATTESTATIONS.md — nothing here may outrun the tree.
>
> HN rules that shape this text ([showhn.html](https://news.ycombinator.com/showhn.html)): it must
> be something people can try without signups; "New features and upgrades ('Foo 1.3.1 is out')
> generally aren't substantive enough"; "Please don't ask friends to upvote or comment."

## Title (pick one; HN allows 80 characters)

1. `Show HN: Bce – CI gate that fails when AI-written code breaks your architecture`
2. `Show HN: Bce – fail-closed architecture conformance for agent-written code`

Prefer 1: it names the pain and the mechanism. If a moderator edits for claims, 2 is the neutral
fallback.

## URL

`https://github.com/blueprint-conformance/bce`

## Body

I kept hitting the same failure with agent-written code: each diff looks fine, tests pass, and a
few weeks later the architecture has quietly drifted — a plugin imports an HTTP client directly, a
module reaches across a layer it should not, a route skips the governed guard. Review didn't catch
it because no single diff was wrong.

bce ("blueprint conformance engine") makes the architecture a merge contract instead of a wiki
page. You commit a versioned JSON blueprint — components, boundaries, dependency rules — and bce
extracts facts from the tree (TypeScript/JavaScript AST and module graphs, plus Python import and
module boundaries), grades conformance deterministically, and exits 0 (pass), 1 (violation) or 2
(structural refusal). An unknown constraint, a missing blueprint or an unsupported critical analysis
refuses; it never passes by default.

Try it with no account or API key (Node 22+):

    npm install --save-dev --save-exact bce-engine@0.6.4
    npx --no-install bce demo

The demo runs one conforming tree and one drifted tree; the drifted one names the forbidden edge
and its source line and exits 1. `bce demo --list` shows six recipes (module layering, egress,
tenant access, extension registration, configuration widening, Python layering).

The same engine runs three ways: CLI, a GitHub Action pinned to a commit, and eleven read-only MCP
tools so the agent can run the gate itself, fix source on RED, and re-run. Policy changes stay out
of MCP; `bce propose` can write a draft rule into quarantine, but the model cannot approve or land
it.

What I tried to do differently:

- **It has to be able to go red.** `bce teeth` refuses a blueprint no realistic change could
  redden. The repo gates itself on every push, and CI runs the engine against an author-designed
  corpus of 35 seeded architecture defects as a build leg — regression evidence, not an independent
  accuracy estimate.
- **Brownfield first.** Advisory mode scores without blocking, a shrink-only baseline lets existing
  violations burn down but not grow, and moving to enforced is a committed, one-way decision.
- **Honest limits, written down.** A score of 100 means the implemented checks passed over the
  observed surface — nothing more. Independent witnesses so far: zero
  (ATTESTATIONS.md says so). I do not claim bce makes agents more successful or cheaper; the
  controlled study that could say that has not run.

It is deliberately narrow — not a linter, not a code-quality platform, not spec-driven codegen.
The comparison page names the nearest tools, including ones that overlap directly, and when to use
them instead: https://blueprint-conformance.github.io/bce/guides/comparison/

Apache-2.0. I'd most value: defect classes the corpus misses, a false GREEN on your repo (the worst
failure this tool can have), and whether you'd trust a blueprint an agent drafted if a human had to
approve it.

## First comment (post immediately after submitting)

Author here. A few things people usually ask, answered up front:

- **Why not ArchUnit / dependency-cruiser / eslint-plugin-boundaries?** If you only need import
  rules in one language, use them — they are mature. bce's bet is one versioned contract across
  TS/JS and Python, three-state exits that refuse instead of passing on the unknown, a vacuity check
  so a rule cannot be decorative, and an MCP loop so the agent hits the same verdict before CI does.
  Side-by-side: https://blueprint-conformance.github.io/bce/guides/comparison/
- **Does it make agents better?** Unknown. A small author-run pilot is published with its limits
  and is explicitly ineligible as product evidence. The trust page shows everything:
  https://blueprint-conformance.github.io/bce/trust/
- **What it does not prove:** a route-guard check finds governed call sites; it does not prove
  authorization runs on every path. The README's evidence boundary spells this out.
- **Want to break it?** The witness kit is five commands, offline, about a minute:
  https://github.com/blueprint-conformance/bce/blob/main/docs/launch/witness-kit.md — if you run
  it on your machine, filing what you saw (pass or fail) is the most useful thing you can do.

I'm around all day to answer.

## Pre-post gates (all must hold; the full list lives in show-hn-draft.md)

- [ ] Required CI contexts green on main HEAD (names in show-hn-draft.md).
- [ ] `npm view bce-engine@0.6.4 version dist.integrity` matches README; the two install commands
      above run clean in a fresh directory on the posting morning.
- [ ] External-witness decision recorded. The launch plan names a linked independent attestation as
      a HARD blocker; ATTESTATIONS.md is at 0 today. Either a witness row exists, or the founder
      records in writing that the post goes out with the zero stated (as the body above does).
- [ ] If lanes 1–4 changed the install line or hero, re-sync this body to the merged README.
- [ ] Founder is available for the first 6 hours after posting.
