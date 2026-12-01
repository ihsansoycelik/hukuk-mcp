/**
 * Deterministic quote verification (PLAN-BURO B4 / Hudson verify_quote pattern).
 *
 * Checks whether a claimed sentence appears inside the corpus window for an id
 * (article text or decision L0/L1). No LLM; folded substring match only.
 */
import { foldNormalized } from "@hukuk/tr-text";
import type { Atif, AtifDurum } from "./atif.ts";
import type { CorpusPort } from "./ports.ts";
import { kimlikNormalize } from "./render.ts";

export interface AlintiGirdi {
  kimlik: string;
  cumle: string;
}

function pencere(corpus: CorpusPort, kimlik: string): { tur: Atif["tur"]; metin: string | null; varMi: boolean } {
  const id = kimlikNormalize(kimlik).split("@")[0]!;
  if (id.startsWith("m:")) {
    const m = corpus.maddeGetir(id);
    return { tur: "madde", metin: m?.metin ?? null, varMi: Boolean(m) };
  }
  if (id.startsWith("k:")) {
    const k = corpus.kararGetir(id);
    const metin = k ? [k.l1, k.l0].filter(Boolean).join("\n") : null;
    return { tur: "karar", metin, varMi: Boolean(k) };
  }
  if (id.startsWith("t/") || id.startsWith("s/")) {
    const kart = corpus.kartGetir(id);
    const metin = kart?.bolumler.map((b) => b.metin).join("\n") ?? null;
    return { tur: "dugum", metin, varMi: Boolean(kart) };
  }
  return { tur: "madde", metin: null, varMi: false };
}

/** True when the folded quote is a contiguous substring of the folded window. */
export function alintiVarMi(kaynak: string, cumle: string): boolean {
  const q = foldNormalized(cumle);
  if (q.length < 8) return false; // too short → refuse false positives
  return foldNormalized(kaynak).includes(q);
}

export function alintiDogrula(corpus: CorpusPort, alintilar: AlintiGirdi[]): Atif[] {
  return alintilar.map((a) => {
    const id = kimlikNormalize(a.kimlik).split("@")[0]!;
    const p = pencere(corpus, id);
    if (!p.varMi || !p.metin) {
      return {
        ham: a.cumle,
        tur: p.tur,
        kimlik: id,
        durum: "KAPSAM" as AtifDurum,
        aciklama: "kimlik korpusta yok; alıntı doğrulanamadı",
      };
    }
    if (alintiVarMi(p.metin, a.cumle)) {
      return {
        ham: a.cumle,
        tur: p.tur,
        kimlik: id,
        durum: "DOGRU" as AtifDurum,
        aciklama: "alıntı korpus penceresinde bulundu (L0/L1 veya madde metni)",
      };
    }
    return {
      ham: a.cumle,
      tur: p.tur,
      kimlik: id,
      durum: "ICERIK_UYUSMUYOR" as AtifDurum,
      aciklama: "alıntı korpus metninde yok (yalnız L0/L1 veya madde metni tarandı; tam metin yok)",
    };
  });
}

const ISARET: Record<string, string> = {
  DOGRU: "✓ DOĞRU",
  ICERIK_UYUSMUYOR: "✗ İÇERİK UYUŞMUYOR",
  PAKET_DISI: "⚠ PAKET DIŞI",
  KAPSAM: "? KAPSAM DIŞI",
  YOK: "✗ YOK",
  MULGA: "⚠ MÜLGA",
  MULGA_KANUN: "⚠ MÜLGA KANUN",
};

export function alintiRaporu(atiflar: Atif[], whitelistVar = false): string {
  const dogru = atiflar.filter((a) => a.durum === "DOGRU").length;
  const uyusmaz = atiflar.filter((a) => a.durum === "ICERIK_UYUSMUYOR").length;
  const paket = atiflar.filter((a) => a.durum === "PAKET_DISI").length;
  const satirlar = atiflar.map(
    (a) => `${ISARET[a.durum] ?? a.durum} ${a.kimlik ?? "-"} | "${a.ham.slice(0, 80)}" | ${a.aciklama}`,
  );
  const wl = whitelistVar
    ? " Whitelist: yalnız paket.okunan kimlikleri otorite sayılır."
    : " Whitelist yok — paket verilmedi; denetim tavsiye niteliğindedir.";
  return [
    `ALINTI DENETİMİ ${atiflar.length} alıntı: ${dogru} doğru, ${uyusmaz} içerik uyuşmuyor, ${paket} paket dışı`,
    ...satirlar,
    `NOT Deterministik alt dize eşleşmesidir; L2/L3 tam metin yoksa karar alıntıları L0/L1 ile sınırlıdır.${wl}`,
  ].join("\n");
}
