/**
 * PLAN-BURO B4 — deterministic quote verify (ICERIK_UYUSMUYOR).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DogrulaInput, DogrulaCikti, DerinlesInput, AlintiGirdi } from "@hukuk/schema";
import { alintiNormalize, alintilariDogrula } from "../src/alinti.ts";
import { atifOzeti, atifRaporu } from "../src/atif.ts";
import { paketDisiIsle } from "../src/paket.ts";
import type { CorpusPort, MaddeKaydi } from "../src/ports.ts";

const madde = (id: string, metin: string): MaddeKaydi => ({
  id,
  mevzuat_id: id.slice(2).split("/")[0]!,
  madde_no: id.split("/")[1]!,
  baslik: "b",
  metin,
  kaynak_url: "https://www.mevzuat.gov.tr/x",
  degisiklik: null,
});

const corpus = {
  maddeGetir: (id: string) =>
    id === "m:6502/11"
      ? madde("m:6502/11", "(1) Malın ayıplı olduğu hallerde tüketici; satıcıdan bedel iadesini, malın ücretsiz onarılmasını, ayıp oranında bedel indirimini veya misli ile değişimini isteme hakkına sahiptir.")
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
      : null,
} as unknown as CorpusPort;

test("alintiNormalize: tr küçük harf ve boşluk birleşir", () => {
  assert.equal(alintiNormalize("  İade   HAKKI  "), "iade hakkı");
});

test("alıntı madde metninde varsa DOGRU", () => {
  const a = alintilariDogrula(
    [{ kimlik: "m:6502/11", cumle: "Malın ayıplı olduğu hallerde tüketici" }],
    corpus,
  );
  assert.equal(a[0]?.durum, "DOGRU");
  assert.equal(a[0]?.kimlik, "m:6502/11");
});

test("uydurma alıntı ICERIK_UYUSMUYOR", () => {
  const a = alintilariDogrula(
    [{ kimlik: "m:6502/11", cumle: "Tüketici her zaman faizsiz kredi talep edebilir" }],
    corpus,
  );
  assert.equal(a[0]?.durum, "ICERIK_UYUSMUYOR");
});

test("karar L1 penceresinde alıntı DOGRU; yoksa ICERIK_UYUSMUYOR", () => {
  const ok = alintilariDogrula(
    [{ kimlik: "k:ygt-13hd-2013-7601-2013-16449", cumle: "seçimlik haklardan bedel iadesi" }],
    corpus,
  );
  assert.equal(ok[0]?.durum, "DOGRU");
  const bad = alintilariDogrula(
    [{ kimlik: "k:ygt-13hd-2013-7601-2013-16449", cumle: "mahkeme manevi tazminata hükmetmiştir" }],
    corpus,
  );
  assert.equal(bad[0]?.durum, "ICERIK_UYUSMUYOR");
});

test("L0/L1 birleşim sınırından dikilmiş alıntı DOGRU olmaz", () => {
  // ends of L1 + start of L0 — only valid if fields are wrongly concatenated
  const a = alintilariDogrula(
    [{ kimlik: "k:ygt-13hd-2013-7601-2013-16449", cumle: "talep edilebilir. bedel iadesine" }],
    corpus,
  );
  assert.equal(a[0]?.durum, "ICERIK_UYUSMUYOR");
});

test("L0/L1 boş karar: kimlik var ama alıntı doğrulanamaz", () => {
  const bos = {
    ...corpus,
    kararGetir: (id: string) =>
      id === "k:ygt-1hd-2020-1-2020-2"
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
  } as unknown as CorpusPort;
  const a = alintilariDogrula([{ kimlik: "k:ygt-1hd-2020-1-2020-2", cumle: "herhangi bir alıntı cümlesi" }], bos);
  assert.equal(a[0]?.durum, "ICERIK_UYUSMUYOR");
  assert.equal(a[0]?.kimlik, "k:ygt-1hd-2020-1-2020-2");
  assert.match(a[0]?.aciklama ?? "", /L0\/L1 metni yok/);
});

test("şema: boş kimlik reddedilir", () => {
  assert.throws(() => AlintiGirdi.parse({ kimlik: "  ", cumle: "ayıplı mal" }));
});

test("tarihli madde alıntısı güncel metne bakar ve uyari taşır", () => {
  const a = alintilariDogrula(
    [{ kimlik: "m:6502/11@2019-01-01", cumle: "Malın ayıplı olduğu hallerde tüketici" }],
    corpus,
  );
  assert.equal(a[0]?.durum, "DOGRU");
  assert.match(a[0]?.uyari ?? "", /as_of=2019-01-01/);
  assert.match(a[0]?.aciklama ?? "", /güncel/);
});

test("paketDisiIsle DOGRU'yu PAKET_DISI yapar; ICERIK_UYUSMUYOR korunur", () => {
  const a = alintilariDogrula(
    [
      { kimlik: "m:6502/11", cumle: "Malın ayıplı olduğu hallerde tüketici" },
      { kimlik: "m:6502/11", cumle: "uydurma cümle burada yoktur kesinlikle" },
    ],
    corpus,
  );
  const islenmis = paketDisiIsle(a, []);
  assert.equal(islenmis.find((x) => x.durum === "PAKET_DISI" || x.durum === "DOGRU")?.durum, "PAKET_DISI");
  assert.equal(islenmis.find((x) => x.durum === "ICERIK_UYUSMUYOR")?.durum, "ICERIK_UYUSMUYOR");
  const o = atifOzeti(islenmis);
  assert.equal(o.icerik_uyusmuyor, 1);
  assert.equal(o.paket_disi, 1);
  assert.match(atifRaporu(islenmis, { whitelistVar: true, alintiVar: true }), /✗ İÇERİK UYUŞMUYOR/);
  assert.match(atifRaporu(islenmis, { whitelistVar: true, alintiVar: true }), /yalnız verilen cümleleri/);
});

test("şema: boş cumle reddedilir; as_of ve ICERIK_UYUSMUYOR kabul", () => {
  assert.throws(() => AlintiGirdi.parse({ kimlik: "m:6502/11", cumle: "   " }));
  const g = DogrulaInput.parse({
    alintilar: [{ kimlik: "m:6502/11", cumle: "ayıplı mal seçimlik" }],
    paket: JSON.stringify({ okunan: ["m:6502/11"], aday: [], aktif_surum: "v1" }),
  });
  assert.equal(g.alintilar?.[0]?.kimlik, "m:6502/11");
  const d = DerinlesInput.parse({ id: "m:6502/11", as_of: "2020-01-01" });
  assert.equal(d.as_of, "2020-01-01");
  const c = DogrulaCikti.parse({
    atiflar: [
      {
        ham: "x",
        tur: "madde",
        kimlik: "m:6502/11",
        durum: "ICERIK_UYUSMUYOR",
        aciklama: "yok",
      },
    ],
    ozet: { dogru: 0, mulga: 0, yok: 0, kapsam: 0, mulga_kanun: 0, icerik_uyusmuyor: 1 },
  });
  assert.equal(c.atiflar[0]!.durum, "ICERIK_UYUSMUYOR");
});
