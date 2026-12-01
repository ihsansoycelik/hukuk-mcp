/**
 * Faz B4 (PLAN-BURO): deterministic quote verify for dogrula(alintilar).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DogrulaInput, DogrulaCikti } from "@hukuk/schema";
import { alintiDogrula, alintiRaporu } from "../src/quote.ts";
import { paketDisiIsle } from "../src/paket.ts";
import type { CorpusPort } from "../src/ports.ts";

function corpus(): CorpusPort {
  return {
    dugumAra: () => [],
    dugumGetir: () => null,
    kartGetir: () => null,
    ara: () => [],
    kararGetir: (id) =>
      id === "k:ygt-3hd-2025-1-2026-2"
        ? {
            karar_id: id,
            skor: 1,
            l0: "bedel iadesine karar verildi",
            l1: "Mahkeme ayıplı malda bedel iadesine karar vermiştir.",
            tarih: "2026-03-30",
            daire: "3. HD",
            mahkeme: "yargitay",
            sonuc: "onama",
            kesinlesme: "kesin",
            agirlik: 70,
            temsilci_uygun: true,
            kaynak_url: "https://x",
          }
        : null,
    maddeGetir: (id) =>
      id === "m:6502/11"
        ? {
            id,
            mevzuat_id: "6502",
            madde_no: "11",
            baslik: "Seçimlik haklar",
            metin: "(1) Malın ayıplı olması durumunda tüketici; ücretsiz onarım, malın ayıpsız misli ile değiştirilmesi, ayıp oranında bedel indirimi veya sözleşmeden dönme haklarından birini kullanabilir.",
            kaynak_url: "https://x",
            degisiklik: null,
          }
        : null,
    argumanlar: () => [],
    meta: () => null,
    yayinSurumu: () => "v-test",
  };
}

test("şema: alintilar alanı parse edilir", () => {
  const g = DogrulaInput.parse({
    alintilar: [{ kimlik: "m:6502/11", cumle: "ücretsiz onarım" }],
    paket: JSON.stringify({ okunan: ["m:6502/11"], aday: [], aktif_surum: "v1" }),
  });
  assert.equal(g.alintilar?.[0]?.kimlik, "m:6502/11");
});

test("alintiDogrula: madde metninde geçen cümle DOGRU", () => {
  const r = alintiDogrula(corpus(), [{ kimlik: "m:6502/11", cumle: "ücretsiz onarım, malın ayıpsız misli ile değiştirilmesi" }]);
  assert.equal(r[0]!.durum, "DOGRU");
  assert.equal(r[0]!.kimlik, "m:6502/11");
});

test("alintiDogrula: uydurma cümle ICERIK_UYUSMUYOR", () => {
  const r = alintiDogrula(corpus(), [{ kimlik: "m:6502/11", cumle: "tüketici her durumda faiz talep edebilir" }]);
  assert.equal(r[0]!.durum, "ICERIK_UYUSMUYOR");
});

test("alintiDogrula: karar L1 penceresinde eşleşme", () => {
  const r = alintiDogrula(corpus(), [
    { kimlik: "k:ygt-3hd-2025-1-2026-2", cumle: "ayıplı malda bedel iadesine karar vermiştir" },
  ]);
  assert.equal(r[0]!.durum, "DOGRU");
});

test("alinti + paket: okunan dışında PAKET_DISI (içerik doğru olsa bile)", () => {
  const ham = alintiDogrula(corpus(), [{ kimlik: "m:6502/11", cumle: "sözleşmeden dönme" }]);
  assert.equal(ham[0]!.durum, "DOGRU");
  const islenmis = paketDisiIsle(ham, []);
  assert.equal(islenmis[0]!.durum, "PAKET_DISI");
});

test("DogrulaCikti ICERIK_UYUSMUYOR kabul eder", () => {
  const c = DogrulaCikti.parse({
    atiflar: [
      {
        ham: "tüketici her durumda faiz talep edebilir",
        tur: "madde",
        kimlik: "m:6502/11",
        durum: "ICERIK_UYUSMUYOR",
        aciklama: "alıntı korpus metninde yok",
      },
    ],
    ozet: { dogru: 0, mulga: 0, yok: 0, kapsam: 0, mulga_kanun: 0, paket_disi: 0, icerik_uyusmuyor: 1 },
  });
  assert.equal(c.atiflar[0]!.durum, "ICERIK_UYUSMUYOR");
});

test("alintiRaporu satırları işaretli", () => {
  const r = alintiDogrula(corpus(), [
    { kimlik: "m:6502/11", cumle: "ücretsiz onarım" },
    { kimlik: "m:6502/11", cumle: "uydurma faiz hakkı" },
  ]);
  const rapor = alintiRaporu(r, true);
  assert.match(rapor, /ALINTI DENETİMİ/);
  assert.match(rapor, /DOĞRU/);
  assert.match(rapor, /İÇERİK UYUŞMUYOR|ICERIK/);
});
