#!/usr/bin/env node
/**
 * Export unmatched BAM targets from `ust_inceleme` for MODE=bam_hedefli collect.
 *
 * After `scripts/build-graph.ts`, many Yargıtay texts name a BAM decision that
 * is not yet in `karar`. Those rows have `alt_karar_id IS NULL`. This script
 * writes `data/raw/bam_hedefli.jsonl` so `pipeline/collect/bedesten.py` can
 * fetch them under ADR-001 pace (1 req/s).
 *
 * Usage:
 *   node scripts/export-bam-hedefli.ts
 *   node scripts/export-bam-hedefli.ts --db data/build/hukuk.db --out data/raw/bam_hedefli.jsonl
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

export interface UstBamSatir {
  seviye: string;
  alt_daire: string | null;
  alt_esas: string | null;
  alt_karar: string | null;
  alt_karar_id: string | null;
}

export interface BamHedef {
  esas: string;
  karar: string;
  daire: string;
}

/** Pure filter+dedupe used by the CLI and unit tests. */
export function bamHedefSatirlari(rows: UstBamSatir[]): BamHedef[] {
  const seen = new Set<string>();
  const out: BamHedef[] = [];
  for (const r of rows) {
    if (r.seviye !== "bam") continue;
    if (r.alt_karar_id) continue;
    const esas = (r.alt_esas ?? "").trim();
    const karar = (r.alt_karar ?? "").trim();
    const daire = (r.alt_daire ?? "").trim();
    if (!esas || !karar || !daire) continue;
    const key = `${esas}|${karar}|${daire}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ esas, karar, daire });
  }
  return out;
}

function main(): void {
  const args = process.argv.slice(2);
  const dbIx = args.indexOf("--db");
  const outIx = args.indexOf("--out");
  const dbPath = dbIx >= 0 ? args[dbIx + 1]! : join(ROOT, "data", "build", "hukuk.db");
  const outPath = outIx >= 0 ? args[outIx + 1]! : join(ROOT, "data", "raw", "bam_hedefli.jsonl");

  if (!existsSync(dbPath)) {
    process.stderr.write(`bulunamadı: ${dbPath}\nÖnce: python3 pipeline/build.py && pnpm build:graph\n`);
    process.exit(1);
  }

  const db = new DatabaseSync(dbPath, { readOnly: true });
  const has = db
    .prepare("SELECT 1 AS v FROM sqlite_master WHERE type='table' AND name='ust_inceleme' LIMIT 1")
    .get() as { v: number } | undefined;
  if (!has) {
    db.close();
    process.stderr.write("ust_inceleme yok — önce scripts/build-graph.ts\n");
    process.exit(1);
  }

  const rows = db
    .prepare(
      `SELECT seviye, alt_daire, alt_esas, alt_karar, alt_karar_id
       FROM ust_inceleme
       WHERE seviye = 'bam'`,
    )
    .all() as UstBamSatir[];
  db.close();

  const hedefler = bamHedefSatirlari(rows);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, hedefler.map((h) => JSON.stringify(h)).join("\n") + (hedefler.length ? "\n" : ""), "utf8");
  process.stderr.write(
    `bam_hedefli ${hedefler.length} hedef → ${outPath} (ust_inceleme BAM satır ${rows.length})\n`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
