# X thread — founder voice

> **DRAFT — not posted.** Founder posts personally from their own account. Placeholders are filled
> by parallel lanes: `{{HERO_IMAGE}}` (the RED → GREEN hero), `{{INSTALL_CMD}}` (the final install
> line), `{{PAPER_URL}}` (the essay). Every post is ≤ 280 characters with placeholders expanded to a
> 23-character link and `{{INSTALL_CMD}}` as the current ~80-character two-command line; recount after filling. Personalise post 1 with a real incident from your own
> repository if you have one — a true specific beats this generic one.

**1/7** (attach `{{HERO_IMAGE}}`)

Every diff my coding agent wrote looked fine. Tests passed. Review passed.

Weeks later: a plugin calling an HTTP client directly, past a boundary we'd agreed on. No single diff was wrong. The architecture just drifted.

So I built a gate for it. 🧵

**2/7**

bce turns your architecture into a merge contract.

You commit a versioned blueprint: components, boundaries, forbidden dependencies. In CI, bce extracts facts from the code and grades it deterministically.

Exit 0 pass. Exit 1 violation. Exit 2 refuse.

**3/7**

The RED names the exact file and line:

forbidden edge extension:greeting.plugin -> axios
at: src/greeting.plugin.ts#L16

Fix the code, run it again: score 100, exit 0.

No LLM in the verdict. Same input, same answer.

**4/7**

Try it in under a minute. No account, no API key, Node 22+:

{{INSTALL_CMD}}

A clean tree passes, a drifted one fails. `bce demo --list` shows six recipes, from module layering to egress.

**5/7**

Built for the agent loop, not just CI:

• CLI for local runs
• GitHub Action pinned to a commit
• 11 read-only MCP tools, so the agent runs the gate, fixes source on RED, and re-runs

An agent can draft a rule into quarantine. Only a human can approve it.

**6/7**

A gate that can't go red isn't a gate.

`bce teeth` refuses decorative rules. The repo gates itself on every push. Unknowns refuse instead of passing.

And the limits are written down: zero independent witnesses so far, and no claim that it makes agents better.

**7/7**

Apache-2.0, TypeScript/JS + Python today.

Repo: https://github.com/blueprint-conformance/bce
Why I think architecture needs a contract, long form: {{PAPER_URL}}

If it gives you a false GREEN, that's the bug I most want to hear about.
