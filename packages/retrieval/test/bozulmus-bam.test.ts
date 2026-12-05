/**
 * Overturned BAM decisions must not be citizen representatives (PLAN-TR P0-B).
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Corpus, ARAMA_AYARLARI } from "../src/index.ts";
import { analyze } from "@hukuk/tr-text";

const BAM = "k:bam-ist-bam-12hd-2022-1-2022-2";
const OK = "k:bam-ist-bam-12hd-2022-3-2022-4";

let dir: string;
let DB: string;
let c: Corpus;

function seed(path: string): void {
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT NOT NULL);
    INSERT INTO meta VALUES ('surum', 'v20261205.test');
    CREATE TABLE dugum (
      id TEXT PRIMARY KEY, ust_id TEXT, ad TEXT, aciklama TEXT,
      tetikleyiciler TEXT, ornek_sorgular TEXT, kurallar TEXT, maddeler TEXT, sira INTEGER, vektor TEXT
    );
    INSERT INTO dugum VALUES (
      't/ayipli-mal/arac', 't/ayipli-mal', 'Araç', 'araç ayıp',
      '["şanzıman","araç"]', '["şanzıman arıza"]', '[]', '["m:6502/11"]', 1, NULL
    );
    CREATE TABLE karar (
      id TEXT PRIMARY KEY, mahkeme TEXT, daire TEXT, esas TEXT, karar_no TEXT,
      tarih TEXT, kesinlesme TEXT, agirlik INTEGER, kaynak_url TEXT,
      ozet_l0 TEXT, ozet_l1 TEXT, token_l0 INTEGER, token_l1 INTEGER,
      dugum_id TEXT, sonuc TEXT, tam_metin_key TEXT
    );
    CREATE VIRTUAL TABLE karar_fts USING fts5(karar_id UNINDEXED, kok, tokenize='unicode61 remove_diacritics 0');
    CREATE TABLE ust_inceleme (
      ust_karar_id TEXT, seviye TEXT, alt_daire TEXT, alt_esas TEXT, alt_karar TEXT,
      alt_karar_id TEXT, ust_sonuc TEXT, kaynak TEXT
    );
  `);
  const kok = analyze("ayıplı mal bedel iadesi şanzıman arıza").kok;
  for (const [id, sonuc] of [
    [BAM, "kabul"],
    [OK, "kabul"],
  ] as const) {
    db.prepare(
      `INSERT INTO karar VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    ).run(
      id,
      "bam",
      "İstanbul BAM 12. HD",
      "2022/1",
      "2022/2",
      "2022-06-01",
      "kesin",
      50,
      "https://x",
      "ayıplı mal bedel iadesi şanzıman arıza",
      "ayıplı mal bedel iadesi şanzıman arıza",
      10,
      10,
      "t/ayipli-mal/arac",
      sonuc,
      "h",
    );
    db.prepare(`INSERT INTO karar_fts (karar_id, kok) VALUES (?,?)`).run(id, kok);
  }
  db.prepare(
    `INSERT INTO ust_inceleme VALUES (?,?,?,?,?,?,?,?)`,
  ).run("k:ygt-3hd-2023-1-2023-2", "bam", "İstanbul BAM 12", "2022/1", "2022/2", BAM, "bozma", "test");
  db.close();
}

before(() => {
  dir = mkdtempSync(join(tmpdir(), "hukuk-boz-"));
  DB = join(dir, "t.db");
  seed(DB);
  c = new Corpus(DB);
});

after(() => {
  c?.close();
  if (dir) rmSync(dir, { recursive: true, force: true });
});

test("bozulmusBamCarpani ayarı tanımlı ve 1'den küçük", () => {
  assert.ok(ARAMA_AYARLARI.bozulmusBamCarpani > 0);
  assert.ok(ARAMA_AYARLARI.bozulmusBamCarpani < 1);
});

test("Yargıtay'da bozulan BAM temsilci olamaz ve skoru düşer", () => {
  const hits = c.ara({ sorgu: "şanzıman ayıplı mal bedel iadesi", limit: 10 });
  const boz = hits.find((h) => h.karar_id === BAM);
  const sag = hits.find((h) => h.karar_id === OK);
  assert.ok(boz, "bozulmuş BAM sonuçta olabilir");
  assert.ok(sag, "sağlam BAM sonuçta olmalı");
  assert.equal(boz!.temsilci_uygun, false);
  assert.equal(sag!.temsilci_uygun, true);
  assert.ok(boz!.skor < sag!.skor, `bozulmuş skor ${boz!.skor} < sağlam ${sag!.skor}`);
});

test("kararGetir bozulmuş BAM için de temsilci_uygun=false", () => {
  assert.equal(c.kararGetir(BAM)?.temsilci_uygun, false);
  assert.equal(c.kararGetir(OK)?.temsilci_uygun, true);
});
