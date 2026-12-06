/**
 * SAYI_UYUSMUYOR + metinDogrula pipeline (whitelist before quantity check).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DogrulaCikti } from "@hukuk/schema";
import {
  alintiDogrula,
  alintiRaporu,
  atifSonrasiCumle,
  eksikHukukiSayilar,
  hukukiSayilar,
  maddeAtifSayiDenetimi,
  metinDogrula,
} from "../src/quote.ts";
import { atifOzeti, atiflariCikar } from "../src/atif.ts";
import type { CorpusPort } from "../src/ports.ts";

const METIN_12 =
  "(1) Ayıplı maldan doğan sorumluluğa ilişkin her türlü hak talebi, ayıp daha sonra ortaya çıkmış olsa bile, malın teslim tarihinden itibaren 2 yıl geçmekle zamanaşımına uğrar.";

function corpusSure(): CorpusPort {
  return {
    dugumAra: () => [],
    dugumGetir: () => null,
    kartGetir: () => null,
    ara: () => [],
    kararGetir: () => null,
    maddeGetir: (id: string) =>
      id === "m:6502/12"
        ? {
            id,
            mevzuat_id: "6502",
            madde_no: "12",
            baslik: "Zamanaşımı",
            metin: METIN_12,
            kaynak_url: "https://x",
            degisiklik: null,
          }
        : null,
    maddeNumaralari: () => ["12"],
    argumanlar: () => [],
    meta: () => null,
    yayinSurumu: () => "v-test",
  } as CorpusPort;
}

test("hukukiSayilar: süre, % önek/sonek, TL; takvim yılı yok; ondalık korunur", () => {
  const s = hukukiSayilar("2 yıl, %10 ve 10%, 1.000 TL; m.11; 2023 yılında; 2,5 yıl; %10,5");
  assert.ok(s.includes("dur:2:yil") && s.includes("dur:2.5:yil"));
  assert.ok(s.includes("pct:10") && s.includes("pct:10.5"));
  assert.ok(s.some((x) => x.startsWith("tl:1000")));
  assert.ok(!s.some((x) => x.includes(":11") || x.includes("2023")));
});

test("eksikHukukiSayilar + alintiDogrula durumları", () => {
  assert.deepEqual(eksikHukukiSayilar("5 yıl", "2 yıl"), ["dur:5:yil"]);
  assert.deepEqual(eksikHukukiSayilar("2,5 yıl", "1,5 yıl"), ["dur:2.5:yil"]);
  const c = corpusSure();
  assert.equal(
    alintiDogrula(c, [{ kimlik: "m:6502/12", cumle: "teslimden itibaren 5 yıl geçmekle zamanaşımına uğrar" }])[0]!.durum,
    "SAYI_UYUSMUYOR",
  );
  assert.match(
    alintiDogrula(c, [{ kimlik: "m:6502/12", cumle: "teslimden itibaren 5 yıl geçmekle zamanaşımına uğrar" }])[0]!.aciklama,
    /5 yıl/,
  );
  assert.equal(
    alintiDogrula(c, [{ kimlik: "m:6502/12", cumle: "teslim tarihinden itibaren 2 yıl içinde faiz" }])[0]!.durum,
    "ICERIK_UYUSMUYOR",
  );
  assert.equal(
    alintiDogrula(c, [{ kimlik: "m:6502/12", cumle: "malın teslim tarihinden itibaren 2 yıl geçmekle zamanaşımına uğrar" }])[0]!
      .durum,
    "DOGRU",
  );
});

test("atifSonrasiCumle ve yinelenen ham", () => {
  const metin = "TKHK m.12 süre 2 yıldır. Sonra TKHK m.12 ile %90 uzama.";
  const sonrasi = atifSonrasiCumle(metin, metin.indexOf("TKHK m.12") + "TKHK m.12".length);
  assert.match(sonrasi, /2 yıl/);
  assert.doesNotMatch(sonrasi, /90/);
  const ham = [
    { ham: "TKHK m.12", tur: "madde" as const, kimlik: "m:6502/12", durum: "DOGRU" as const, aciklama: "a" },
    { ham: "TKHK m.12", tur: "madde" as const, kimlik: "m:6502/12", durum: "DOGRU" as const, aciklama: "b" },
  ];
  const out = maddeAtifSayiDenetimi(corpusSure(), metin, ham);
  assert.equal(out[0]!.durum, "DOGRU");
  assert.equal(out[1]!.durum, "SAYI_UYUSMUYOR");
});

test("metinDogrula: boş paket → PAKET_DISI (SAYI değil); şema + rapor", () => {
  const c = corpusSure();
  // Extraction needs takma ad resolution — corpus must resolve TKHK via maddeGetir paths in atiflariCikar
  const metin = "6502 sayılı Kanunun 12. maddesi uyarınca süre %90 uzar.";
  const cikar = atiflariCikar(metin, c);
  assert.ok(cikar.some((a) => a.kimlik === "m:6502/12" && a.durum === "DOGRU"));
  const disi = metinDogrula(c, metin, []);
  assert.equal(disi.find((a) => a.kimlik === "m:6502/12")?.durum, "PAKET_DISI");
  const sayi = metinDogrula(c, metin, ["m:6502/12"]);
  assert.equal(sayi.find((a) => a.kimlik === "m:6502/12")?.durum, "SAYI_UYUSMUYOR");

  const parsed = DogrulaCikti.parse({
    atiflar: [{ ham: "5 yıl", tur: "madde", kimlik: "m:6502/12", durum: "SAYI_UYUSMUYOR", aciklama: "x" }],
    ozet: { dogru: 0, mulga: 0, yok: 0, kapsam: 0, mulga_kanun: 0, sayi_uyusmuyor: 1 },
  });
  assert.equal(atifOzeti(parsed.atiflar).sayi_uyusmuyor, 1);
  const rapor = alintiRaporu(alintiDogrula(c, [{ kimlik: "m:6502/12", cumle: "99 yıldır iddia" }]));
  assert.match(rapor, /SAYI UYUŞMUYOR/);
  assert.match(rapor, /99 yıl/);
});
