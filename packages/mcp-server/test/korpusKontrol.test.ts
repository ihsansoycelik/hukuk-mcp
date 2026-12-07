/**
 * Korpus bütünlük kapısı — boş DB reddedilir; fixture golden kimlikleri geçer.
 */
import assert from "node:assert/strict";
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { FIXTURE_KIMLIKLER, korpusKontrol } from "../src/korpusKontrol.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const FIXTURE = join(ROOT, "data", "build", "fixture.db");
const TMP = join(ROOT, "data", "build", "korpus-kontrol-tmp");

function fixtureHazirla(): void {
  mkdirSync(dirname(FIXTURE), { recursive: true });
  const r = spawnSync(process.execPath, ["--no-warnings", "packages/mcp-server/test/make-fixture.ts", FIXTURE], {
    cwd: ROOT,
    encoding: "utf8",
  });
  assert.equal(r.status, 0, `make-fixture failed: ${r.stderr || r.stdout}`);
  assert.ok(existsSync(FIXTURE));
}

test("boş dosya acilis profilinde reddedilir", () => {
  mkdirSync(TMP, { recursive: true });
  const bos = join(TMP, "bos.db");
  writeFileSync(bos, "");
  const r = korpusKontrol(bos, "acilis");
  assert.equal(r.ok, false);
  assert.ok(r.hatalar.some((h) => /boyut|bayt/i.test(h)));
  unlinkSync(bos);
});

test("karar tablosu olmayan DB acilis'te reddedilir (Corpus ctor hizası)", () => {
  mkdirSync(TMP, { recursive: true });
  const yol = join(TMP, "semasiz.db");
  if (existsSync(yol)) unlinkSync(yol);
  const db = new DatabaseSync(yol);
  db.exec("CREATE TABLE meta (k TEXT PRIMARY KEY, v TEXT NOT NULL); CREATE TABLE dugum (id TEXT PRIMARY KEY);");
  db.prepare("INSERT INTO meta (k,v) VALUES ('surum','v-test')").run();
  db.prepare("INSERT INTO dugum (id) VALUES ('t/x')").run();
  db.close();
  const r = korpusKontrol(yol, "acilis");
  assert.equal(r.ok, false);
  assert.ok(r.hatalar.some((h) => /karar/.test(h)), r.hatalar.join("; "));
  unlinkSync(yol);
});

test("olmayan yol reddedilir", () => {
  const r = korpusKontrol(join(TMP, "yok.db"), "acilis");
  assert.equal(r.ok, false);
  assert.ok(r.hatalar.some((h) => /yok/i.test(h)));
});

test("fixture profili golden kimliklerle geçer", () => {
  fixtureHazirla();
  const r = korpusKontrol(FIXTURE, "fixture");
  assert.equal(r.ok, true, r.hatalar.join("; "));
  assert.equal(r.sayim.surum, FIXTURE_KIMLIKLER.surum);
  assert.ok(r.sayim.dugum >= 40);
  assert.ok(r.sayim.karar_atif !== null);
  assert.ok(r.ozetHash.length === 16);
});

test("fixture yayin profiline yetmez (bilinçli alt sınır)", () => {
  fixtureHazirla();
  const r = korpusKontrol(FIXTURE, "yayin");
  assert.equal(r.ok, false);
  assert.ok(r.hatalar.length > 0);
});
