# Why a legal MCP server should not call an LLM

Draft for EN channels (dev.to / blog / Show HN). Numbers: ÖLÇÜLDÜ where tagged; do not
inflate. Publish date: _TBD by maintainer_.

## Hook

If your legal tool invents article numbers, it is worse than silence. General models are
weakest exactly where citizens need certainty: Turkish consumer and social-security law.

## What hukuk-mcp does

hukuk-mcp is an MIT-licensed [MCP](https://modelcontextprotocol.io) server. You describe a
situation in plain language; one tool call returns rights, deadlines, the competent forum,
and citations that resolve to rows in a shipped SQLite corpus (`m:6502/11`, `k:ygt-…`).

Install:

```bash
npx -y hukuk-mcp
```

## The invariant

**No generative LLM on the query path.** The server selects from the corpus, runs dated
rule tables, and formats. The LLM stays on the *client* (Claude, Codex, Cursor). That keeps
answers auditable and offline-friendly: no question leaves the machine, no telemetry.

Measured (public bench / eval): routing top-1 ≈ 97%, steady-state p95 ≈ 22 ms. Case-law
search Recall@5 is 50.1% — still below our 85% gate; we say so in the README.

## Why MCP

Agents already speak MCP. Five read-only tools beat a grab-bag of live-fetch endpoints when
the job is “one cited answer under a token budget,” not “another search UI.”

## Call to action

Repo: <https://github.com/ihsansoycelik/hukuk-mcp> · npm: `hukuk-mcp` · not legal advice.
Contributions welcome: wrong-answer issues and `data/ornekler/` one-liners.
