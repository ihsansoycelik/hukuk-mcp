/**
 * Deterministic quote verification (PLAN-BURO B4).
 *
 * Given {kimlik, cumle}, check whether the cited sentence appears in the
 * compiled article text or decision L0/L1. No LLM, no fuzzy paraphrase:
 * NFC + tr-lower + whitespace collapse, then substring containment.
 */
import type { Atif } from "./atif.ts";
import type { CorpusPort } from "./ports.ts";
import { kimlikNormalize } from "./render.ts";
import { idTuru } from "@hukuk/schema";

export interface AlintiGirdi {
  kimlik: string;
  cumle: string;
}

/** Normalize for deterministic containment checks. */
export function alintiNormalize(s: string): string {
  return s
    .normalize("NFC")
    .toLocaleLowerCase("tr")
    .replace(/\s+/g, " ")
    .trim();
}

/** Corpus window for a citation id (madde.metin or karar L1/L0). */
export function alintiPenceresi(corpus: CorpusPort, kimlikHam: string): { kimlik: string; tur: "madde" | "karar"; metin: string } | null {
  const [kok, asof] = kimlikNormalize(kimlikHam).split("@");
  const id = kok ?? kimlikHam;
  const tur = idTuru(id);
  if (tur === "madde") {
    const m = corpus.maddeGetir(id, asof);
    if (!m) return null;
    return { kimlik: m.id, tur: "madde", metin: m.metin };
  }
  if (tur === "karar") {
    const k = corpus.kararGetir(id);
    if (!k) return null;
    return { kimlik: k.karar_id, tur: "karar", metin: [k.l1, k.l0].filter(Boolean).join("\n") };
  }
  return null;
}

/**
 * Verify each quote against the corpus window.
 * Missing identity → KAPSAM/YOK-style Atif; missing substring → ICERIK_UYUSMUYOR.
 */
export function alintilariDogrula(alintilar: AlintiGirdi[], corpus: CorpusPort): Atif[] {
  const out: Atif[] = [];
  for (const a of alintilar) {
    const ham = a.cumle.trim();
    if (!ham) continue;
    const pencere = alintiPenceresi(corpus, a.kimlik);
    if (!pencere) {
      const tur = idTuru(kimlikNormalize(a.kimlik).split("@")[0] ?? a.kimlik);
      out.push({
        ham,
        tur: tur === "karar" ? "karar" : "madde",
        kimlik: kimlikNormalize(a.kimlik).split("@")[0] ?? a.kimlik,
        durum: tur === "madde" || tur === "karar" ? (tur === "madde" ? "YOK" : "KAPSAM") : "KAPSAM",
        aciklama: "alıntı kimliği korpusta yok; cümle doğrulanamadı",
      });
      continue;
    }
    const hedef = alintiNormalize(ham);
    const kaynak = alintiNormalize(pencere.metin);
    if (hedef.length < 8) {
      out.push({
        ham,
        tur: pencere.tur,
        kimlik: pencere.kimlik,
        durum: "ICERIK_UYUSMUYOR",
        aciklama: "alıntı çok kısa (<8 karakter normalize); yanlış pozitif riski",
      });
      continue;
    }
    if (kaynak.includes(hedef)) {
      out.push({
        ham,
        tur: pencere.tur,
        kimlik: pencere.kimlik,
        durum: "DOGRU",
        aciklama: `${pencere.tur} penceresinde alıntı bulundu`,
      });
    } else {
      out.push({
        ham,
        tur: pencere.tur,
        kimlik: pencere.kimlik,
        durum: "ICERIK_UYUSMUYOR",
        aciklama: "alıntı L0/L1 veya madde metninde yok (paraphrase / uydurma olabilir)",
      });
    }
  }
  return out;
}
