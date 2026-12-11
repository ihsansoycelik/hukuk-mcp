import test from "node:test";
import assert from "node:assert/strict";
import { idTuru } from "@hukuk/schema";
import { dogrulaId } from "../src/dogrulaKimlik.ts";
import type { CorpusPort } from "../src/ports.ts";

const emptyCorpus = {
  maddeGetir: () => null,
  kararGetir: () => null,
  kanunVarMi: () => false,
} as unknown as CorpusPort;

test("dogrula(y:…) → KAPSAM, uydurma madde yok (ADR-009)", () => {
  assert.equal(idTuru("y:mesafeli-sozlesmeler/7"), "yonetmelik");
  const a = dogrulaId(emptyCorpus, "y:mesafeli-sozlesmeler/7");
  assert.equal(a.tur, "yonetmelik");
  assert.equal(a.durum, "KAPSAM");
  assert.ok(a.aciklama.includes("ADR-009"));
});
