/**
 * Deterministic quote verification (PLAN-BURO B4 / Hudson verify_quote pattern).
 *
 * Checks whether a claimed sentence appears inside the corpus window for an id
 * (article text or decision L0/L1). No LLM; folded substring match only.
 * L0 and L1 are checked independently so a quote stitched across the join
 * cannot pass. Dated madde ids still hit current text — disclosed via uyari.
 */
import { foldNormalized } from "@hukuk/tr-text";
import type { Atif, AtifDurum } from "./atif.ts";
import type { CorpusPort } from "./ports.ts";
import { kimlikNormalize } from "./render.ts";

export interface AlintiGirdi {
  kimlik: string;
  cumle: string;
}

interface Pencere {
  tur: Atif["tur"];
  /** Independent text windows; a quote must match inside one of them. */
  pencereler: string[];
  varMi: boolean;
  asof?: string;
}

function pencere(corpus: CorpusPort, kimlikHam: string): Pencere {
  const [kok, asof] = kimlikNormalize(kimlikHam).split("@");
  const id = kok ?? kimlikHam;
  if (id.startsWith("m:")) {
    const m = corpus.maddeGetir(id, asof);
    return {
      tur: "madde",
      pencereler: m?.metin?.trim() ? [m.metin] : [],
      varMi: Boolean(m),
      asof,
    };
  }
  if (id.startsWith("k:")) {
    const k = corpus.kararGetir(id);
    const pencereler = k ? [k.l1, k.l0].filter((s): s is string => Boolean(s && s.trim())) : [];
    return { tur: "karar", pencereler, varMi: Boolean(k) };
  }
  if (id.startsWith("t/") || id.startsWith("s/")) {
    const kart = corpus.kartGetir(id);
    const pencereler = kart ? kart.bolumler.map((b) => b.metin).filter((s) => s.trim()) : [];
    return { tur: "dugum", pencereler, varMi: Boolean(kart) };
  }
  return { tur: "madde", pencereler: [], varMi: false };
}

/** True when the folded quote is a contiguous substring of one folded window. */
export function alintiVarMi(kaynak: string, cumle: string): boolean {
  const q = foldNormalized(cumle);
  if (q.length < 8) return false; // too short → refuse false positives
  return foldNormalized(kaynak).includes(q);
}

function penceredeVar(cumle: string, pencereler: string[]): boolean {
  const q = foldNormalized(cumle);
  if (q.length < 8) return false;
  return pencereler.some((p) => foldNormalized(p).includes(q));
}

export function alintiDogrula(corpus: CorpusPort, alintilar: AlintiGirdi[]): Atif[] {
  return alintilar.map((a) => {
    const id = kimlikNormalize(a.kimlik).split("@")[0]!;
    const p = pencere(corpus, a.kimlik);
    const asofUyari = p.asof
      ? `as_of=${p.asof}: eski metin korpusta yok; yalnız güncel metin kontrol edildi`
      : undefined;
    if (!p.varMi) {
      return {
        ham: a.cumle,
        tur: p.tur,
        kimlik: id,
        durum: "KAPSAM" as AtifDurum,
        aciklama: "kimlik korpusta yok; alıntı doğrulanamadı",
      };
    }
    if (p.pencereler.length === 0) {
      return {
        ham: a.cumle,
        tur: p.tur,
        kimlik: id,
        durum: "ICERIK_UYUSMUYOR" as AtifDurum,
        aciklama: "kimlik korpusta var ama L0/L1 veya madde metni yok; alıntı doğrulanamadı",
        ...(asofUyari ? { uyari: asofUyari } : {}),
      };
    }
    if (penceredeVar(a.cumle, p.pencereler)) {
      return {
        ham: a.cumle,
        tur: p.tur,
        kimlik: id,
        durum: "DOGRU" as AtifDurum,
        aciklama: asofUyari
          ? `alıntı güncel pencerede bulundu (${asofUyari})`
          : "alıntı korpus penceresinde bulundu (L0/L1 veya madde metni)",
        ...(asofUyari ? { uyari: asofUyari } : {}),
      };
    }
    return {
      ham: a.cumle,
      tur: p.tur,
      kimlik: id,
      durum: "ICERIK_UYUSMUYOR" as AtifDurum,
      aciklama: asofUyari
        ? `alıntı güncel metinde yok (${asofUyari})`
        : "alıntı korpus metninde yok (yalnız L0/L1 veya madde metni tarandı; tam metin yok)",
      ...(asofUyari ? { uyari: asofUyari } : {}),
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
    `NOT Deterministik alt dize eşleşmesidir; L0 ve L1 ayrı tarandı; L2/L3 yoksa karar alıntıları L0/L1 ile sınırlıdır.${wl}`,
  ].join("\n");
}
