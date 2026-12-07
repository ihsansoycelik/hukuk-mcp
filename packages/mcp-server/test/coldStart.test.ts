/**
 * Soğuk başlangıç regresyon kapısı — spawn → ilk tools/list.
 *
 * Bench (ÖLÇÜLDÜ): hukuk.db ~460–776 ms; fixture ölçümü ~3,3 s (paylaşımlı makine).
 * CI tavanı bilinçli gevşek: catastrophic regresyon / asılı kalma yakalar, flaky fail etmez.
 * Sıkılaştırmak için: HUKUK_COLD_START_TAVAN_MS=5000 pnpm test
 */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const FIXTURE = join(ROOT, "data", "build", "fixture.db");
/** Varsayılan tavan (ms). Ölçülen fixture soğuk başlangıç ~3 s; CI paylaşımlı koşucu payı. */
const TAVAN_MS = Number(process.env.HUKUK_COLD_START_TAVAN_MS ?? 15_000);

function fixtureHazirla(): void {
  if (existsSync(FIXTURE)) return;
  const r = spawnSync(process.execPath, ["--no-warnings", "packages/mcp-server/test/make-fixture.ts", FIXTURE], {
    cwd: ROOT,
    encoding: "utf8",
  });
  assert.equal(r.status, 0, `make-fixture: ${r.stderr || r.stdout}`);
}

test(`soğuk başlangıç (spawn→tools/list) ≤ ${TAVAN_MS} ms`, async () => {
  fixtureHazirla();
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [join(ROOT, "packages/mcp-server/src/index.ts")],
    cwd: ROOT,
    env: { ...process.env, HUKUK_DB: FIXTURE } as Record<string, string>,
    stderr: "pipe",
  });
  const client = new Client({ name: "cold-start", version: "0" }, { capabilities: {} });
  const t0 = performance.now();
  try {
    const istekTimeout = TAVAN_MS + 5_000;
    await client.connect(transport, { timeout: istekTimeout });
    // connect timeout alone does not bound tools/list — hang after init must still fail.
    const { tools } = await client.listTools(undefined, { timeout: istekTimeout });
    const ms = performance.now() - t0;
    console.log(`# soğuk başlangıç: ${ms.toFixed(1)} ms (tavan ${TAVAN_MS})`);
    assert.equal(tools.length, 5, "tools/list 5 araç dönmeli");
    assert.ok(ms <= TAVAN_MS, `soğuk başlangıç ${ms.toFixed(1)} ms > tavan ${TAVAN_MS} ms`);
  } finally {
    await client.close();
  }
});
