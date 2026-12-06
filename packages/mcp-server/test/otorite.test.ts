import { test } from "node:test";
import assert from "node:assert/strict";
import { otoriteSatiri } from "../src/render.ts";

test("otoriteSatiri: Yargıtay + ağırlık + kesinleşme", () => {
  assert.equal(
    otoriteSatiri({ mahkeme: "yargitay", agirlik: 70, kesinlesme: "kesin", temsilci_uygun: true }),
    "OTORİTE Yargıtay | ağırlık 70 | kesin",
  );
});

test("otoriteSatiri: BAM temsilci değil bayrağı", () => {
  assert.match(
    otoriteSatiri({ mahkeme: "bam", agirlik: 40, kesinlesme: "kesinlesmedi", temsilci_uygun: false }),
    /OTORİTE BAM \(istinaf\).*temsilci değil/,
  );
});
