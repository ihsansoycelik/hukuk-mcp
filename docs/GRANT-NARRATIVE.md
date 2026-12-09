# Grant narrative (English, copy-paste) — canonical

> **Canonical English application text.** `BASVURU.md` §2 points here; do not maintain
> a second full English block. Expand or trim per program; do not invent metrics.
> Numbers stay tagged ÖLÇÜLDÜ / BELGE / TAHMİN in `PLAN-GRANT.md`.

## Short (~200 words) — default

**Project.** hukuk-mcp is an offline, MIT-licensed MCP server for Turkish consumer law and
social-security (SGK) questions. A user describes a situation in plain language; the server
returns the relevant statute articles, rule-computed deadlines and monetary thresholds, the
competent forum, a step-by-step path and example court decisions, all with resolvable
citations (`m:6502/11`, `k:ygt-3hd-…`). No LLM is called at query time; the corpus (14 laws,
5,266 articles, 3,018 Court of Cassation and appeals-court decisions) ships inside the npm
package; local stdio steady-state p95 latency ≈ 22 ms (first calls excluded; measured in
[bench/report.md](../bench/report.md)). Code is MIT; official texts follow
[`DATA-LICENSE.md`](../DATA-LICENSE.md).

**Why it matters.** Turkish-language legal material is scattered across government sites with
no machine-friendly access, and general LLMs routinely invent article numbers and deadlines.
hukuk-mcp turns "compile, then read" into an auditable pipeline: a `dogrula` tool checks that
every cited law and decision exists, and parameters not yet confirmed by a lawyer are labelled
`[teyit bekliyor]` instead of presented as fact. It is an MCP runtime for agents (Claude,
Cursor, Codex), not a library with hundreds of dependents.

**Maintenance.** Local corpus integrity gate before every release, benchmark and eval suites
with published numbers (including weak ones: case-law Recall@5 is 50.1%, marked experimental),
ADRs for every sourcing decision.

**Use of credits / subscription.** Maintainer velocity only: PR review, issue triage from
"wrong answer" reports into the golden set, docs and release hygiene — **never** generating
legal answers on the query path.

## Anthropic discretionary add-on (keep total ≤500 words)

Add after the short block if the form allows:

hukuk-mcp is early (first commit 2026-11-26) and below numeric maintainer thresholds
(downloads, dependents, external contributors). We apply on ecosystem impact: a deterministic,
cite-every-legal-sentence, privacy-preserving Turkish-law tool surface for the MCP ecosystem.
Evidence: npm package `hukuk-mcp`, MCP Registry / Glama listings, public benches, SECURITY.md,
and this repository’s invariants (no generative model in-server). Claude Ultra would speed
ontology and corpus triage by the maintainer; it would not be wired into answers.
