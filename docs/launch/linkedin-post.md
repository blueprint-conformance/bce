# LinkedIn post — founder voice

> **DRAFT — not posted.** Founder posts personally. Attach `{{HERO_IMAGE}}` as the post image (common
> practice is a native image rather than a link card; put the repo link in the post text, and the
> essay link in the first comment). Fill `{{INSTALL_CMD}}` and `{{PAPER_URL}}` from the parallel
> lanes. Replace the opening incident with a sharper true one from your own repository if you have
> one; keep it true either way.

---

Every pull request my coding agents opened looked fine. Tests passed. Review passed.

And yet, weeks later, the architecture had drifted: a plugin calling an HTTP client directly,
straight past a boundary we had agreed on. No single diff was wrong. It drifted one plausible change
at a time.

That is the failure mode of agent-written code nobody's review process is built for. So I built a
gate for it.

bce (blueprint conformance engine) makes your architecture a merge contract:
→ You commit a versioned blueprint: components, boundaries, forbidden dependencies.
→ In CI, bce reads the code and grades it deterministically. No LLM in the verdict.
→ A violation names the exact file and line and blocks the merge. Unknowns refuse instead of passing.
→ Agents can run the same gate themselves over MCP, fix the code, and re-run — but only a human can
  approve a policy change.

It starts in advisory mode with a shrink-only baseline, so existing debt burns down instead of
blocking day one.

What it does not claim: there are zero independent witnesses yet, and no evidence that it makes
agents more productive. Those limits are published in the repository, on purpose.

Try it in under a minute, no account needed:
{{INSTALL_CMD}}

Open source, Apache-2.0: https://github.com/blueprint-conformance/bce

If you lead a team shipping agent-written code: what boundary keeps breaking for you?

---

**First comment:** The long-form argument for why architecture needs a contract, not a wiki page:
{{PAPER_URL}}
