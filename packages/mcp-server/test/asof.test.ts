/**
 * Faz A1 (PLAN-BURO): derinles as_of alanı — @tarih eki veya ayrı parametre.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DerinlesInput } from "@hukuk/schema";
import { asOfCoz, asOfUyariSatirlari } from "../src/zaman.ts";
import type { CorpusPort, DegisiklikKaydi } from "../src/ports.ts";

test("şema: as_of ISO alanı parse edilir", () => {
  const g = DerinlesInput.parse({ id: "m:6502/11", as_of: "2020-01-15" });
  assert.equal(g.as_of, "2020-01-15");
});

test("asOfCoz: alan, yoksa @eki, ikisi de yoksa null; alan @ekini ezer", () => {
  assert.deepEqual(asOfCoz("m:6502/11@2019-05-01", undefined), { kimlik: "m:6502/11", asof: "2019-05-01" });
  assert.deepEqual(asOfCoz("m:6502/11@2019-05-01", "2021-03-01"), { kimlik: "m:6502/11", asof: "2021-03-01" });
  assert.deepEqual(asOfCoz("m:6502/11", "2021-03-01"), { kimlik: "m:6502/11", asof: "2021-03-01" });
  assert.deepEqual(asOfCoz("m:6502/11", undefined), { kimlik: "m:6502/11", asof: null });
});

test("asOfUyariSatirlari: as_of sonrası değişiklik varsa açıkça söyler, eski metin uydurmaz", () => {
  const deg: DegisiklikKaydi[] = [
    { fikra: null, tur: "degisik", tarih: "2022-03-24", kanun_no: "7392", kanun_madde: "6" },
  ];
  const corpus = {
    degisiklikler: (id: string) => (id === "m:6502/48" ? deg : []),
  } as unknown as CorpusPort;
  const u = asOfUyariSatirlari(corpus, "m:6502/48", "2020-01-01");
  assert.equal(u.length, 1);
  assert.match(u[0]!, /AS_OF 01\.01\.2020/);
  assert.match(u[0]!, /korpusta yok|güncel metin/i);
  const sonraYok = asOfUyariSatirlari(corpus, "m:6502/48", "2022-03-24");
  assert.equal(sonraYok.length, 1);
  assert.match(sonraYok[0]!, /AS_OF 24\.03\.2022/);
  assert.match(sonraYok[0]!, /değişiklik kaydı yok/);
  assert.deepEqual(asOfUyariSatirlari(corpus, "m:6502/48", null), []);
  const belirsiz = asOfUyariSatirlari(corpus, "m:6502/99", "2020-01-01");
  assert.match(belirsiz[0]!, /değişiklik geçmişi belirsiz/);
});
