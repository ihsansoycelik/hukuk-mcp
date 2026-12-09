# hukuk-mcp: Turkish Law MCP Server (Türk Hukuku MCP)

[![npm](https://img.shields.io/npm/v/hukuk-mcp)](https://www.npmjs.com/package/hukuk-mcp) [![npm downloads](https://img.shields.io/npm/dm/hukuk-mcp)](https://www.npmjs.com/package/hukuk-mcp) [![CI](https://github.com/ihsansoycelik/hukuk-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/ihsansoycelik/hukuk-mcp/actions/workflows/ci.yml) [![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/ihsansoycelik/hukuk-mcp/badge)](https://scorecard.dev/viewer/?uri=github.com/ihsansoycelik/hukuk-mcp) [![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**Turkish law MCP server**: Turkish **consumer law** and **social security (SGK)** as an MCP server. Describe a
situation; get rights, deadlines, competent authority, and cited articles in **one call**.

Runs offline. No generative LLM on the query path. Deadlines and money thresholds come
from a dated rule engine. The npm package ships a compiled SQLite corpus.

**Publish gate (BELGE:** `packages/mcp-server/src/korpusKontrol.ts` `TABAN.yayin`**):**
≥14 statutes, ≥5 000 articles, ≥200 decisions, non-empty citation/appeal graph tables.
**Current measured package contents (ÖLÇÜLDÜ):** see the Turkish [README](README.md)
(e.g. 14 statutes / 5 266 articles / 3 018 decisions as of 26 Nov 2026).

```bash
npx -y hukuk-mcp
```

![hukuk_sor answering a recurring gearbox defect in a new car, with cited articles](docs/demo.svg)

Trimmed from real server output (`node scripts/demo-svg.ts`); the server answers in Turkish.

## Why this exists

Most Turkish-law MCP servers fetch live documents and expose many search tools. This one
**compiles once, answers locally**: **5 tools (BELGE:** MCP server surface**)**, a token
budget, and deterministic rules (limitation periods, consumer arbitration thresholds,
mediation prerequisites, SGK timelines). Citations resolve to ids that exist in the
database (`m:6502/11`, `k:ygt-…`).

Measured numbers and competitor notes (Turkish): [docs/RAKIPLER.md](docs/RAKIPLER.md),
[bench/report.md](bench/report.md). Open-source roadmap: [docs/PLAN-OSS.md](docs/PLAN-OSS.md).

## Install

Node.js **≥22.13 (BELGE:** `package.json` `engines`)**.

```bash
claude mcp add hukuk -- npx -y hukuk-mcp
```

Other clients (Cursor, Claude Desktop, VS Code, Windsurf):

```json
{
  "mcpServers": {
    "hukuk": { "command": "npx", "args": ["-y", "hukuk-mcp"] }
  }
}
```

HTTP: `npx -y hukuk-mcp --http 8787` → `http://127.0.0.1:8787/mcp` (POST only; default
port **8787 BELGE:** `cli.ts`). Put TLS and access control in front if you expose it.

## Try it without installing

[![hukuk-mcp MCP server](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp/badges/card.svg)](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp)

On [Glama](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp) you can browse the tools, check the
quality score and test the server online with [MCP Inspector](https://glama.ai/mcp/inspector).

## Tools

| Tool | Role |
| --- | --- |
| `hukuk_sor` | One-shot card: summary, rules, rights, roadmap, missing facts, sample decisions |
| `derinles` | Open an id (`m:6502/11`, `k:…`, `t/…`) |
| `ara` | Search decisions (court/year filters) |
| `hesapla` | Run one deadline / threshold / venue rule |
| `dogrula` | Check statute and decision citations against the corpus |

All read-only. Scope is consumer + SGK; rent, labour (severance), crime, family are out of
scope — the server says so instead of inventing a topic.

## Limits

Not legal advice. Corpus is not the entire case law. Some rule parameters are marked
`[teyit bekliyor]` until a lawyer reviews them. Full decision texts are not stored; official
URLs are. Answers are valid as-of the corpus date.

## License

Code: MIT. Corpus: [DATA-LICENSE.md](DATA-LICENSE.md). Contributing: [CONTRIBUTING.md](CONTRIBUTING.md).
Security reports: [SECURITY.md](SECURITY.md). Changes: [CHANGELOG.md](CHANGELOG.md).
