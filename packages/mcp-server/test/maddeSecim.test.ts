import { test } from "node:test";
import assert from "node:assert/strict";
import { ftsKey } from "@hukuk/tr-text";
import { GENEL_KOKLER, GENEL_HUKUK_KELIMELERI, kartMaddeleri, nadirKokSec, nadirSorgulari, rrfIdBirlestir, sorguKokleri } from "../src/maddeSecim.ts";

test("generic legal words are stemmed with ftsKey and dropped", () => {
  for (const k of GENEL_HUKUK_KELIMELERI) for (const s of ftsKey(k).split(" ")) assert.ok(GENEL_KOKLER.has(s));
  const kokler = sorguKokleri("davacı vekili ayıplı araç davalı mahkeme");
  const secim = nadirKokSec(kokler, () => 5);
  for (const g of GENEL_KOKLER) assert.ok(!secim.includes(g));
  assert.ok(secim.length >= 1);
});

test("rare-term selection: df 0 dropped, lowest df first, capped", () => {
  const df: Record<string, number> = { a: 100, b: 3, c: 0, d: 7, e: 3 };
  const sec = nadirKokSec(["a", "b", "c", "d", "e"], (k) => df[k]!, 3);
  assert.deepEqual(sec, ["b", "e", "d"]); // c dropped (df 0), b/e tie keeps query order
});

test("nadirSorgulari: AND of top 3, OR of all", () => {
  const q = nadirSorgulari(["a", "b", "c", "d"]);
  assert.equal(q.and, '"a" AND "b" AND "c"');
  assert.equal(q.or, '"a" OR "b" OR "c" OR "d"');
  assert.deepEqual(nadirSorgulari(["a"]), { and: null, or: '"a"' });
  assert.deepEqual(nadirSorgulari([]), { and: null, or: null });
});

test("rrfIdBirlestir: shared ids rise, ties favour first list", () => {
  const r = rrfIdBirlestir([["x", "y", "z"], ["z", "w"]], 10);
  assert.equal(r[0], "z");
  assert.equal(r.length, 4);
  assert.deepEqual(rrfIdBirlestir([["a", "b"], ["c"]], 2), ["a", "c"]);
});

test("kartMaddeleri: kaynaklar first, then section citations, deduped", () => {
  const ids = kartMaddeleri(["m:6502/11", "k:1"], ["x [m:6502/12] y [m:6502/11] [m:6098/49]"]);
  assert.deepEqual(ids, ["m:6502/11", "m:6502/12", "m:6098/49"]);
});
