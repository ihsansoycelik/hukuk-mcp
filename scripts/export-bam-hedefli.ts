#!/usr/bin/env node
/**
 * Export unmatched BAM targets from `ust_inceleme` for MODE=bam_hedefli collect.
 *
 * After `scripts/build-graph.ts`, many Yargıtay texts name a BAM decision that
 * is not yet in `karar`. Those rows have `alt_karar_id IS NULL`. This script
 * writes `data/raw/bam_hedefli.jsonl` so `pipeline/collect/bedesten.py` can
 * fetch them under ADR-001 pace (1 req/s).
 *
 * Targets are ordered by how many distinct Yargıtay decisions cite them, so the
 * 1 req/s budget fills the most-linked BAM ids first.
 *
 * Usage:
 *   node scripts/export-bam-hedefli.ts
 *   node scripts/export-bam-hedefli.ts --db data/build/hukuk.db --out data/raw/bam_hedefli.jsonl
 *   node scripts/export-bam-hedefli.ts --limit 200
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
  /** Distinct Yargıtay decisions naming this BAM (optional; sorts descending). */
  referans_sayisi?: number;
}

export interface BamHedef {
  esas: string;
  karar: string;
  daire: string;
}

/** Pure filter+dedupe+priority used by the CLI and unit tests. */
export function bamHedefSatirlari(rows: UstBamSatir[]): BamHedef[] {
  const best = new Map<string, { hedef: BamHedef; n: number }>();
  for (const r of rows) {
    if (r.seviye !== "bam") continue;
    if (r.alt_karar_id) continue;
    const esas = (r.alt_esas ?? "").trim();
    const karar = (r.alt_karar ?? "").trim();
    const daire = (r.alt_daire ?? "").trim();
    if (!esas || !karar || !daire) continue;
    const key = `${esas}|${karar}|${daire}`;
    const n = r.referans_sayisi ?? 1;
    const onceki = best.get(key);
    if (!onceki) best.set(key, { hedef: { esas, karar, daire }, n });
    else onceki.n += n;
  }
  return [...best.values()]
    .sort((a, b) => b.n - a.n || a.hedef.esas.localeCompare(b.hedef.esas))
    .map((x) => x.hedef);
}

function main(): void {
  const args = process.argv.slice(2);
  const dbIx = args.indexOf("--db");
  const outIx = args.indexOf("--out");
  const limitIx = args.indexOf("--limit");
  const dbPath = dbIx >= 0 ? args[dbIx + 1]! : join(ROOT, "data", "build", "hukuk.db");
  const outPath = outIx >= 0 ? args[outIx + 1]! : join(ROOT, "data", "raw", "bam_hedefli.jsonl");
  const limit = limitIx >= 0 ? Math.max(1, Number(args[limitIx + 1]) || 0) : 0;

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
      `SELECT seviye, alt_daire, alt_esas, alt_karar, alt_karar_id,
              COUNT(DISTINCT ust_karar_id) AS referans_sayisi
       FROM ust_inceleme
       WHERE seviye = 'bam' AND (alt_karar_id IS NULL OR alt_karar_id = '')
       GROUP BY alt_daire, alt_esas, alt_karar
       ORDER BY referans_sayisi DESC`,
    )
    .all() as UstBamSatir[];
  db.close();

  let hedefler = bamHedefSatirlari(rows);
  if (limit > 0) hedefler = hedefler.slice(0, limit);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, hedefler.map((h) => JSON.stringify(h)).join("\n") + (hedefler.length ? "\n" : ""), "utf8");
  process.stderr.write(
    `bam_hedefli ${hedefler.length} hedef → ${outPath} (gruplanmış BAM satır ${rows.length}${limit ? `, limit ${limit}` : ""})\n`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main();
}
