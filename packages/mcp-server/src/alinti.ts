/**
 * Deterministic quote verification (PLAN-BURO B4).
 *
 * Given {kimlik, cumle}, check whether the cited sentence appears in the
 * compiled article text or decision L0/L1. No LLM, no fuzzy paraphrase:
 * NFC + tr-lower + whitespace collapse, then substring containment.
 *
 * L0 and L1 are checked independently (never concatenated) so a quote that
 * only exists across the join boundary cannot pass. Dated madde ids (`@as_of`)
 * still hit current text only — disclosed via `uyari` / aciklama.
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

export interface AlintiPencere {
  kimlik: string;
  tur: "madde" | "karar";
  /** Independent text windows; a quote must match inside one of them. */
  pencereler: string[];
  /** Present when the caller asked for a historical article version. */
  asof?: string;
}

/** Corpus windows for a citation id (madde.metin or karar L1 / L0 separately). */
export function alintiPenceresi(corpus: CorpusPort, kimlikHam: string): AlintiPencere | null {
  const [kok, asof] = kimlikNormalize(kimlikHam).split("@");
  const id = kok ?? kimlikHam;
  const tur = idTuru(id);
  if (tur === "madde") {
    const m = corpus.maddeGetir(id, asof);
    if (!m) return null;
    return { kimlik: m.id, tur: "madde", pencereler: [m.metin], asof };
  }
  if (tur === "karar") {
    const k = corpus.kararGetir(id);
    if (!k) return null;
    // Empty L0/L1 still means the decision exists; quote is unverifiable, not missing.
    const pencereler = [k.l1, k.l0].filter((s): s is string => Boolean(s && s.trim()));
    return { kimlik: k.karar_id, tur: "karar", pencereler };
  }
  return null;
}

function penceredeVar(hedef: string, pencereler: string[]): boolean {
  return pencereler.some((p) => alintiNormalize(p).includes(hedef));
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
    const asofUyari = pencere.asof
      ? `as_of=${pencere.asof}: eski metin korpusta yok; yalnız güncel metin kontrol edildi`
      : undefined;
    if (pencere.pencereler.length === 0) {
      out.push({
        ham,
        tur: pencere.tur,
        kimlik: pencere.kimlik,
        durum: "ICERIK_UYUSMUYOR",
        aciklama: "kimlik korpusta var ama L0/L1 metni yok; alıntı doğrulanamadı",
        ...(asofUyari ? { uyari: asofUyari } : {}),
      });
      continue;
    }
    if (hedef.length < 8) {
      out.push({
        ham,
        tur: pencere.tur,
        kimlik: pencere.kimlik,
        durum: "ICERIK_UYUSMUYOR",
        aciklama: "alıntı çok kısa (<8 karakter normalize); yanlış pozitif riski",
        ...(asofUyari ? { uyari: asofUyari } : {}),
      });
      continue;
    }
    if (penceredeVar(hedef, pencere.pencereler)) {
      out.push({
        ham,
        tur: pencere.tur,
        kimlik: pencere.kimlik,
        durum: "DOGRU",
        aciklama: asofUyari
          ? `${pencere.tur} güncel penceresinde alıntı bulundu (${asofUyari})`
          : `${pencere.tur} penceresinde alıntı bulundu`,
        ...(asofUyari ? { uyari: asofUyari } : {}),
      });
    } else {
      out.push({
        ham,
        tur: pencere.tur,
        kimlik: pencere.kimlik,
        durum: "ICERIK_UYUSMUYOR",
        aciklama: asofUyari
          ? `alıntı güncel ${pencere.tur} metninde yok (${asofUyari})`
          : "alıntı L0/L1 veya madde metninde yok (paraphrase / uydurma olabilir)",
        ...(asofUyari ? { uyari: asofUyari } : {}),
      });
    }
  }
  return out;
}
