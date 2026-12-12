/**
 * Faz A1 (PLAN-BURO): derinles as_of alanı — @tarih eki veya ayrı parametre.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DerinlesInput } from "@hukuk/schema";
import { asOfCoz, asOfUyariSatirlari, yonetmelikAsOfSatirlari } from "../src/zaman.ts";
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

test("yonetmelikAsOfSatirlari: metindeki RG işaretlerinden as_of sonrası değişiklikleri sayar", () => {
  const metin = "(Değişik:RG-23/8/2022-31932)(1) Birinci. (2) (Ek:RG-24/5/2025-32909) İkinci. (3) (Mülga:RG-4/11/2023-32359)";
  const u = yonetmelikAsOfSatirlari(metin, "2020-01-01");
  assert.equal(u.length, 2);
  assert.match(u[0]!, /AS_OF 01\.01\.2020/);
  assert.match(u[0]!, /sürüm geçmişi korpusta tutulmuyor/);
  assert.match(u[1]!, /3 değişiklik/);
  assert.match(u[1]!, /23\.08\.2022 \(RG 31932\)/);
  assert.match(u[1]!, /04\.11\.2023 \(RG 32359\)/);
  assert.match(u[1]!, /24\.05\.2025 \(RG 32909\)/);
  assert.ok(u[1]!.indexOf("2022") < u[1]!.indexOf("2023") && u[1]!.indexOf("2023") < u[1]!.indexOf("2025"), "tarih sırasıyla");
});

test("yonetmelikAsOfSatirlari: yalnız as_of'tan sonrakiler; sonrası yoksa bunu söyler; işaret yoksa belirsiz der", () => {
  const metin = "(Değişik:RG-23/8/2022-31932)(1) Birinci. (2) (Ek:RG-24/5/2025-32909) İkinci.";
  const u = yonetmelikAsOfSatirlari(metin, "2023-01-01");
  assert.match(u[1]!, /1 değişiklik/);
  assert.match(u[1]!, /24\.05\.2025/);
  assert.doesNotMatch(u[1]!, /23\.08\.2022/);
  const sonra = yonetmelikAsOfSatirlari(metin, "2026-01-01");
  assert.match(sonra[1]!, /sonra değişiklik işareti yok/);
  const isaretsiz = yonetmelikAsOfSatirlari("(1) Düz metin.", "2020-01-01");
  assert.match(isaretsiz[1]!, /değişiklik işareti yok.*belirsiz|belirsiz/);
  assert.deepEqual(yonetmelikAsOfSatirlari(metin, null), []);
});
