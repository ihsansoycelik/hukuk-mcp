/**
 * SAYI_UYUSMUYOR — Turkish adaptation of Korean Law MCP NUMBER_MISMATCH:
 * durations, TL amounts and percentages claimed near a citation must appear
 * in the cited article / L0–L1 window (offline, no LLM).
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
} from "../src/quote.ts";
import { atifOzeti } from "../src/atif.ts";
import { paketDisiIsle } from "../src/paket.ts";
import type { CorpusPort } from "../src/ports.ts";

function corpusSure(): CorpusPort {
  return {
    dugumAra: () => [],
    dugumGetir: () => null,
    kartGetir: () => null,
    ara: () => [],
    kararGetir: () => null,
    maddeGetir: (id) =>
      id === "m:6502/12"
        ? {
            id,
            mevzuat_id: "6502",
            madde_no: "12",
            baslik: "Zamanaşımı",
            metin:
              "(1) Ayıplı maldan doğan sorumluluğa ilişkin her türlü hak talebi, ayıp daha sonra ortaya çıkmış olsa bile, malın teslim tarihinden itibaren 2 yıl geçmekle zamanaşımına uğrar. Faiz oranı yüzde 1,5 değildir; süre 1,5 yıl değildir.",
            kaynak_url: "https://x",
            degisiklik: null,
          }
        : null,
    argumanlar: () => [],
    meta: () => null,
    yayinSurumu: () => "v-test",
  };
}

test("hukukiSayilar: süre, % önek/sonek ve TL; çıplak madde no yok", () => {
  const s = hukukiSayilar("2 yıl içinde %10 indirim, ayrıca 10% KDV ve 1.000 TL bedel; m.11");
  assert.ok(s.some((x) => x.startsWith("dur:2:yil")));
  assert.ok(s.some((x) => x === "pct:10"));
  assert.ok(s.some((x) => x.startsWith("tl:1000")));
  assert.ok(!s.some((x) => x.includes(":11")));
});

test("hukukiSayilar: ondalık süre korunur; takvim yılı süre sayılmaz", () => {
  assert.ok(hukukiSayilar("2,5 yıl içinde").includes("dur:2.5:yil"));
  assert.ok(hukukiSayilar("%10,5 faiz").includes("pct:10.5"));
  assert.equal(hukukiSayilar("2023 yılında teslim edildi").length, 0);
  assert.ok(hukukiSayilar("2 yılı doldu").includes("dur:2:yil"));
});

test("eksikHukukiSayilar: kaynakta olmayan 5 yılı yakalar", () => {
  const kaynak = "malın tesliminden itibaren 2 yıl geçmekle zamanaşımına uğrar";
  assert.deepEqual(eksikHukukiSayilar("teslimden itibaren 5 yıl içinde dava açılır", kaynak), ["dur:5:yil"]);
  assert.deepEqual(eksikHukukiSayilar("teslimden itibaren 2 yıl içinde", kaynak), []);
  assert.deepEqual(eksikHukukiSayilar("2,5 yıl içinde", "1,5 yıl geçer"), ["dur:2.5:yil"]);
});

test("alintiDogrula: yanlış süre SAYI_UYUSMUYOR ve 5 yıl etiketi", () => {
  const r = alintiDogrula(corpusSure(), [
    {
      kimlik: "m:6502/12",
      cumle: "ayıplı maldan doğan hak talebi teslimden itibaren 5 yıl geçmekle zamanaşımına uğrar",
    },
  ]);
  assert.equal(r[0]!.durum, "SAYI_UYUSMUYOR");
  assert.match(r[0]!.aciklama, /5 yıl/);
});

test("alintiDogrula: doğru süre ama uydurma metin → ICERIK_UYUSMUYOR (sayı tutuyor)", () => {
  const r = alintiDogrula(corpusSure(), [
    { kimlik: "m:6502/12", cumle: "teslim tarihinden itibaren 2 yıl içinde faiz talep edilebilir" },
  ]);
  assert.equal(r[0]!.durum, "ICERIK_UYUSMUYOR");
});

test("alintiDogrula: kaynakta geçen süreli alıntı DOGRU", () => {
  const r = alintiDogrula(corpusSure(), [
    {
      kimlik: "m:6502/12",
      cumle: "malın teslim tarihinden itibaren 2 yıl geçmekle zamanaşımına uğrar",
    },
  ]);
  assert.equal(r[0]!.durum, "DOGRU");
});

test("atifSonrasiCumle: nokta ile keser, sonraki cümleyi almaz", () => {
  const metin = "TKHK m.12 uyarınca süre 2 yıldır. Ayrıca 99 yıl iddiası yalandır.";
  const i = metin.indexOf("TKHK m.12") + "TKHK m.12".length;
  const w = atifSonrasiCumle(metin, i);
  assert.match(w, /2 yıl/);
  assert.doesNotMatch(w, /99/);
});

test("maddeAtifSayiDenetimi: atıf sonrası uydurma yüzde", () => {
  const c = corpusSure();
  const ham = [
    {
      ham: "TKHK m.12",
      tur: "madde" as const,
      kimlik: "m:6502/12",
      durum: "DOGRU" as const,
      aciklama: "var",
    },
  ];
  const metin = "TKHK m.12 uyarınca zamanaşımı %90 oranında uzar.";
  const out = maddeAtifSayiDenetimi(c, metin, ham);
  assert.equal(out[0]!.durum, "SAYI_UYUSMUYOR");
  assert.match(out[0]!.aciklama, /%90/);
});

test("maddeAtifSayiDenetimi: yinelenen aynı ham farklı pencereler", () => {
  const c = corpusSure();
  const ham = [
    { ham: "TKHK m.12", tur: "madde" as const, kimlik: "m:6502/12", durum: "DOGRU" as const, aciklama: "a" },
    { ham: "TKHK m.12", tur: "madde" as const, kimlik: "m:6502/12", durum: "DOGRU" as const, aciklama: "b" },
  ];
  const metin =
    "TKHK m.12 ile süre 2 yıldır. Sonra tekrar TKHK m.12 denilerek %90 uzama iddia edilir.";
  const out = maddeAtifSayiDenetimi(c, metin, ham);
  assert.equal(out[0]!.durum, "DOGRU");
  assert.equal(out[1]!.durum, "SAYI_UYUSMUYOR");
});

test("paketDisiIsle önce: whitelist dışı SAYI'ya düşmez", () => {
  const c = corpusSure();
  const ham = [
    {
      ham: "TKHK m.12",
      tur: "madde" as const,
      kimlik: "m:6502/12",
      durum: "DOGRU" as const,
      aciklama: "var",
    },
  ];
  const metin = "TKHK m.12 uyarınca zamanaşımı %90 uzar.";
  const paketli = paketDisiIsle(ham, []);
  assert.equal(paketli[0]!.durum, "PAKET_DISI");
  const out = maddeAtifSayiDenetimi(c, metin, paketli);
  assert.equal(out[0]!.durum, "PAKET_DISI");
});

test("DogrulaCikti SAYI_UYUSMUYOR kabul eder", () => {
  const c = DogrulaCikti.parse({
    atiflar: [
      {
        ham: "5 yıl",
        tur: "madde",
        kimlik: "m:6502/12",
        durum: "SAYI_UYUSMUYOR",
        aciklama: "sayı yok",
      },
    ],
    ozet: {
      dogru: 0,
      mulga: 0,
      yok: 0,
      kapsam: 0,
      mulga_kanun: 0,
      sayi_uyusmuyor: 1,
    },
  });
  assert.equal(c.atiflar[0]!.durum, "SAYI_UYUSMUYOR");
  const o = atifOzeti(c.atiflar);
  assert.equal(o.sayi_uyusmuyor, 1);
});

test("alintiRaporu SAYI satırını işaretler", () => {
  const r = alintiDogrula(corpusSure(), [
    {
      kimlik: "m:6502/12",
      cumle: "konutlarda süre 99 yıldır diye iddia",
    },
  ]);
  const rapor = alintiRaporu(r);
  assert.match(rapor, /SAYI UYUŞMUYOR/);
  assert.match(rapor, /99 yıl/);
});
