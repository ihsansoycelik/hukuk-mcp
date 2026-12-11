import test from "node:test";
import assert from "node:assert/strict";
import { ID_PATTERNS, idTuru } from "../src/index.ts";

test("idTuru: madde / karar / dugum / arguman", () => {
  assert.equal(idTuru("m:6502/11"), "madde");
  assert.equal(idTuru("k:ygt-3hd-2025-1-2026-2"), "karar");
  assert.equal(idTuru("t/ayipli-mal/arac"), "dugum");
  assert.equal(idTuru("a:t-arac-gizli-ayip"), "arguman");
});

test("idTuru: yonetmelik (ADR-009)", () => {
  assert.ok(ID_PATTERNS.yonetmelik.test("y:mesafeli-sozlesmeler/7"));
  assert.equal(idTuru("y:mesafeli-sozlesmeler/7"), "yonetmelik");
  assert.equal(idTuru("y:tuketici-kredisi/12"), "yonetmelik");
  assert.equal(idTuru("y:bad"), "bilinmiyor");
});
