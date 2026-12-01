/**
 * Faz A (PLAN-BURO): mod=buro render, paket round-trip, dogrula PAKET_DISI.
 * Tests written first against the planned contract.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import type { Kart, KuralSonucu } from "@hukuk/schema";
import { HukukSorInput, DogrulaInput, DogrulaCikti, paketCoz } from "@hukuk/schema";
import { hukukSor, yeniOturum } from "../src/hukukSor.ts";
import { paketBirlestir, paketDisiIsle } from "../src/paket.ts";
import { atiflariCikar, atifOzeti, atifRaporu } from "../src/atif.ts";
import { tokenSay } from "../src/budget.ts";
import type { CorpusPort, KuralPort } from "../src/ports.ts";

const kart: Kart = {
  dugum_id: "t/ayipli-mal/arac",
  surum: 3,
  durum: "taslak",
  girdi_hash: "h",
  token: 100,
  kaynaklar: ["m:6502/11", "m:6502/12"],
  bolumler: [
    { etiket: "ÖZET", metin: "Araçta ayıp varsa dört seçimlik hakkınız vardır [m:6502/11].", token: 20, oncelik: 10 },
    {
      etiket: "HAKLAR",
      metin: "- dönme [m:6502/11]\n- onarım [m:6502/11]\n- indirim [m:6502/11]\n- değişim [m:6502/11]",
      token: 40,
      oncelik: 30,
    },
    {
      etiket: "YOL",
      metin: "1) yazılı bildirim [m:6502/11]\n2) hakem heyeti [m:6502/68]\n3) dava [m:6502/73]",
      token: 40,
      oncelik: 40,
    },
    { etiket: "DİKKAT", metin: "- ikinci elde en az bir yıl [m:6502/12]", token: 20, oncelik: 80 },
  ],
};

function sahteCorpus(): CorpusPort {
  return {
    dugumAra: () => [{ id: "t/ayipli-mal/arac", ad: "Araç", skor: 0.9, aciklama: "araç ayıbı", tetikler: ["şanzıman"] }],
    dugumGetir: () => null,
    kartGetir: () => kart,
    ara: () => [
      {
        karar_id: "k:ygt-13hd-2013-7601-2013-16449",
        skor: 0.8,
        l0: "bedel iadesine karar verildi",
        l1: "",
        tarih: "2013-06-17",
        daire: "13. HD",
        mahkeme: "yargitay",
        sonuc: "kabul",
        kesinlesme: "kesin",
        agirlik: 70,
        temsilci_uygun: true,
        kaynak_url: "https://x",
      },
    ],
    kararGetir: () => null,
    maddeGetir: () => null,
    argumanlar: () => [],
    meta: () => null,
    yayinSurumu: () => "v20261022.1",
  };
}

const sahteKural: KuralPort = {
  varMi: (id) => id === "ayip_zamanasimi",
  calistir: (): KuralSonucu => ({
    sonuc: { tarih: "2027-03-14" },
    kisa: "teslimden iki yıl sonra doluyor",
    dayanak: ["m:6502/12@2026-10-22"],
    varsayimlar: [],
    eksik_girdiler: [],
    uyarilar: [],
    parametre_surumu: "v20261022.1",
    onay_durumu: "teyit_bekliyor",
  }),
};

test("şema: mod ve paket_onceki (JSON string) parse edilir", () => {
  const g = HukukSorInput.parse({
    ozet: "araç şanzıman arızası",
    mod: "buro",
    paket_onceki: JSON.stringify({ okunan: ["m:6502/11"], aday: ["k:ygt-1"], aktif_surum: "v1" }),
  });
  assert.equal(g.mod, "buro");
  assert.equal(typeof g.paket_onceki, "string");
  assert.deepEqual(paketCoz(g.paket_onceki)?.okunan, ["m:6502/11"]);
});

test("mod=buro: KURALLAR ve DERINLES kalır, YOL/HAKLAR kısalır, bütçe ≤ 2000", () => {
  const oturum = yeniOturum();
  const r = hukukSor(
    HukukSorInput.parse({ ozet: "aracımda şanzıman arızası var paramı istiyorum", mod: "buro" }),
    sahteCorpus(),
    sahteKural,
    oturum,
  );
  assert.match(r.metin, /MOD buro/);
  assert.match(r.metin, /KURALLAR/);
  assert.match(r.metin, /DERINLES/);
  // vatandaş yol/haklar uzun hali büroda stub'a iner
  assert.doesNotMatch(r.metin, /3\) dava/);
  assert.match(r.metin, /HAKLAR\n- dönme .*tam liste: derinles/);
  assert.doesNotMatch(r.metin, /- onarım|- indirim|- değişim/);
  assert.ok(r.token <= 2000, `token ${r.token}`);
  assert.equal(r.yapisal.mod, "buro");
  assert.ok(r.yapisal.paket);
  // hukuk_sor opens nothing; identities stay in aday until derinles
  assert.ok(r.yapisal.paket!.aday.includes("t/ayipli-mal/arac"));
  assert.equal(r.yapisal.paket!.okunan.length, 0);
});

test("mod=vatandas (varsayılan): tam YOL satırları korunur", () => {
  const r = hukukSor(
    HukukSorInput.parse({ ozet: "aracımda şanzıman arızası var paramı istiyorum" }),
    sahteCorpus(),
    sahteKural,
    yeniOturum(),
  );
  assert.doesNotMatch(r.metin, /MOD buro/);
  assert.match(r.metin, /YOL\n/);
  assert.match(r.metin, /hakem heyeti/);
  assert.equal(r.yapisal.mod ?? "vatandas", "vatandas");
});

test("paketBirlestir: istemci round-trip; okunan adaydan çıkar", () => {
  const a = paketBirlestir(undefined, { aday: ["k:1", "m:6502/11"], aktif_surum: "v1" }, "v1");
  const b = paketBirlestir(a, { okunan: ["m:6502/11"], aktif_surum: "v1" }, "v1");
  assert.deepEqual(b.okunan, ["m:6502/11"]);
  assert.deepEqual(b.aday, ["k:1"]);
  assert.equal(b.aktif_surum, "v1");
});

test("paketBirlestir: ek.as_of=null önceki tarihi siler; omit korur", () => {
  const onceki = paketBirlestir(undefined, { as_of: "2020-01-01", aktif_surum: "v1" }, "v1");
  const temiz = paketBirlestir(onceki, { as_of: null, okunan: ["m:1"], aktif_surum: "v1" }, "v1");
  assert.equal(temiz.as_of, null);
  const koru = paketBirlestir(onceki, { okunan: ["m:1"], aktif_surum: "v1" }, "v1");
  assert.equal(koru.as_of, "2020-01-01");
});

test("hukuk_sor erken çıkışta paket_onceki korunur", () => {
  const bos = sahteCorpus();
  bos.dugumAra = () => [];
  const r = hukukSor(
    HukukSorInput.parse({
      ozet: "xyzqwerty unrelated nonsense",
      paket_onceki: JSON.stringify({ okunan: ["m:6502/11"], aday: [], aktif_surum: "v1" }),
    }),
    bos,
    sahteKural,
    yeniOturum(),
  );
  assert.ok(r.hata);
  assert.deepEqual(r.yapisal.paket?.okunan, ["m:6502/11"]);
});

test("dogrula PAKET_DISI: korpusta var ama paket.okunan dışında", () => {
  const corpus = {
    maddeGetir: (id: string) =>
      id.startsWith("m:6502/")
        ? { id, kanun_no: "6502", madde_no: id.split("/")[1]!, baslik: "x", metin: "metin", kaynak_url: "u", degisiklik: null }
        : null,
    kararGetir: () => null,
    kanunVarMi: (no: string) => no === "6502",
  };
  const atiflar = atiflariCikar("TKHK m.11 ve TKHK m.12", corpus as never);
  assert.equal(atiflar.filter((a) => a.durum === "DOGRU").length, 2);
  const islenmis = paketDisiIsle(atiflar, ["m:6502/11"]);
  assert.equal(islenmis.find((a) => a.kimlik === "m:6502/11")?.durum, "DOGRU");
  assert.equal(islenmis.find((a) => a.kimlik === "m:6502/12")?.durum, "PAKET_DISI");
  const o = atifOzeti(islenmis);
  assert.equal(o.dogru, 1);
  assert.equal(o.paket_disi, 1);
  assert.match(atifRaporu(islenmis), /⚠ PAKET DIŞI/);
});

test("DogrulaInput paket alanı ve DogrulaCikti PAKET_DISI kabul eder", () => {
  const g = DogrulaInput.parse({
    metin: "TKHK m.11",
    paket: JSON.stringify({ okunan: ["m:6502/11"], aday: [], aktif_surum: "v1" }),
  });
  assert.deepEqual(paketCoz(g.paket)?.okunan, ["m:6502/11"]);
  const c = DogrulaCikti.parse({
    atiflar: [{ ham: "m.12", tur: "madde", kimlik: "m:6502/12", durum: "PAKET_DISI", aciklama: "x" }],
    ozet: { dogru: 0, mulga: 0, yok: 0, kapsam: 0, mulga_kanun: 0, paket_disi: 1 },
  });
  assert.equal(c.atiflar[0]!.durum, "PAKET_DISI");
});

test("büro yanıtı token sayısı vatandaştan kısa veya eşit (aynı bütçe)", () => {
  const girdi = { ozet: "aracımda şanzıman arızası var paramı istiyorum", butce: 1500 };
  const v = hukukSor(HukukSorInput.parse(girdi), sahteCorpus(), sahteKural, yeniOturum());
  const b = hukukSor(HukukSorInput.parse({ ...girdi, mod: "buro" }), sahteCorpus(), sahteKural, yeniOturum());
  assert.ok(b.token <= v.token, `buro ${b.token} > vatandas ${v.token}`);
  assert.ok(tokenSay(b.metin) <= 1500);
});
