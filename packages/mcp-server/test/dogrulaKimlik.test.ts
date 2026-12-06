/**
 * dogrula id/künye resolution — BAM künye must resolve like kararAdaylari.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { dogrulaId, dogrulaKunye, kunyeToId } from "../src/dogrulaKimlik.ts";
import type { CorpusPort } from "../src/ports.ts";

test("kunyeToId: BAM künye → bam kimliği (Yargıtay HD değil)", () => {
  const kunye = "İstanbul Bölge Adliye Mahkemesi 12. Hukuk Dairesi 2021/77 E. 2022/88 K.";
  assert.deepEqual(kunyeToId(kunye), ["k:bam-ist-bam-12hd-2021-77-2022-88"]);
});

test("kunyeToId: Yargıtay HD → ygt + emsal adayları", () => {
  const aday = kunyeToId("3. Hukuk Dairesi 2021/1234 E. 2022/567 K.");
  assert.ok(aday.some((a) => a.startsWith("k:ygt-3hd-")));
  assert.ok(aday.some((a) => a.startsWith("k:emsal-3hd-")));
});

test("dogrulaKunye: BAM korpusta varsa DOGRU + bozulma uyarısı", () => {
  const BAM = "k:bam-ist-bam-12hd-2021-77-2022-88";
  const corpus = {
    kararGetir: (id: string) =>
      id === BAM
        ? {
            karar_id: BAM,
            skor: 1,
            l0: "",
            l1: "",
            tarih: "2022-04-05",
            daire: "İstanbul BAM 12. HD",
            mahkeme: "bam",
            sonuc: "kabul",
            kesinlesme: "kesin",
            agirlik: 50,
            temsilci_uygun: false,
            kaynak_url: "https://example.invalid/bam",
          }
        : null,
    ustInceleme: () => ({ ust_karar_id: "k:ygt-11hd-1-1-1-1", ust_sonuc: "bozma" }),
  } as unknown as CorpusPort;
  const kunye = "İstanbul Bölge Adliye Mahkemesi 12. Hukuk Dairesi 2021/77 E. 2022/88 K.";
  const a = dogrulaKunye(corpus, kunye, kunyeToId(kunye));
  assert.equal(a.durum, "DOGRU");
  assert.equal(a.kimlik, BAM);
  assert.match(a.uyari ?? "", /bozulmuş/i);
});

test("dogrulaId: bilinmeyen biçim KAPSAM", () => {
  const a = dogrulaId({} as CorpusPort, "xyz-not-an-id");
  assert.equal(a.durum, "KAPSAM");
});
