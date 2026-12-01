/**
 * Extra quote-verify edge cases (PLAN-BURO B4 cubic follow-ups).
 * Core happy-path lives in quote.test.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { AlintiGirdi } from "@hukuk/schema";
import { alintiDogrula } from "../src/quote.ts";
import type { CorpusPort } from "../src/ports.ts";

const corpus = {
  maddeGetir: (id: string) =>
    id === "m:6502/11"
      ? {
          id,
          mevzuat_id: "6502",
          madde_no: "11",
          baslik: "b",
          metin: "(1) Malın ayıplı olduğu hallerde tüketici seçimlik haklarını kullanabilir.",
          kaynak_url: "https://x",
          degisiklik: null,
        }
      : null,
  kararGetir: (id: string) =>
    id === "k:ygt-13hd-2013-7601-2013-16449"
      ? {
          karar_id: id,
          skor: 1,
          l0: "bedel iadesine karar verildi",
          l1: "Ayıplı araçta seçimlik haklardan bedel iadesi talep edilebilir.",
          tarih: "2013-06-17",
          daire: "13. HD",
          mahkeme: "yargitay",
          sonuc: "kabul",
          kesinlesme: "kesin",
          agirlik: 70,
          temsilci_uygun: true,
          kaynak_url: "https://x",
        }
      : id === "k:ygt-1hd-2020-1-2020-2"
        ? {
            karar_id: id,
            skor: 1,
            l0: "",
            l1: "   ",
            tarih: "2020-01-01",
            daire: "1. HD",
            mahkeme: "yargitay",
            sonuc: "kabul",
            kesinlesme: "kesin",
            agirlik: 70,
            temsilci_uygun: true,
            kaynak_url: "https://x",
          }
        : null,
  kartGetir: () => null,
} as unknown as CorpusPort;

test("L0/L1 birleşim sınırından dikilmiş alıntı DOGRU olmaz", () => {
  const a = alintiDogrula(corpus, [
    { kimlik: "k:ygt-13hd-2013-7601-2013-16449", cumle: "talep edilebilir. bedel iadesine" },
  ]);
  assert.equal(a[0]?.durum, "ICERIK_UYUSMUYOR");
});

test("L0/L1 boş karar: kimlik var ama alıntı doğrulanamaz", () => {
  const a = alintiDogrula(corpus, [{ kimlik: "k:ygt-1hd-2020-1-2020-2", cumle: "herhangi bir alıntı cümlesi burada" }]);
  assert.equal(a[0]?.durum, "ICERIK_UYUSMUYOR");
  assert.equal(a[0]?.kimlik, "k:ygt-1hd-2020-1-2020-2");
  assert.match(a[0]?.aciklama ?? "", /metni yok|doğrulanamadı/);
});

test("tarihli madde alıntısı güncel metne bakar ve uyari taşır", () => {
  const a = alintiDogrula(corpus, [
    { kimlik: "m:6502/11@2019-01-01", cumle: "Malın ayıplı olduğu hallerde tüketici" },
  ]);
  assert.equal(a[0]?.durum, "DOGRU");
  assert.match(a[0]?.uyari ?? "", /as_of=2019-01-01/);
});

test("şema: boş kimlik/cumle reddedilir", () => {
  assert.throws(() => AlintiGirdi.parse({ kimlik: "  ", cumle: "ayıplı mal seçimlik" }));
  assert.throws(() => AlintiGirdi.parse({ kimlik: "m:6502/11", cumle: "   " }));
});
