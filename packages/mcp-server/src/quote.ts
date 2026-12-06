/**
 * Deterministic quote verification (PLAN-BURO B4 / Hudson verify_quote pattern).
 *
 * Checks whether a claimed sentence appears inside the corpus window for an id
 * (article text or decision L0/L1). No LLM; folded substring match only.
 * L0 and L1 are checked independently so a quote stitched across the join
 * cannot pass. Dated madde ids still hit current text — disclosed via uyari.
 *
 * SAYI_UYUSMUYOR (Korean Law MCP NUMBER_MISMATCH, TR adaptation): when the quote
 * is not a contiguous substring, claimed durations / TL amounts / percentages
 * that do not appear in the source window are flagged separately from generic
 * content mismatch — so a fabricated "5 yıl" against a "2 yıl" article is visible.
 */
import { foldNormalized, trFold, trLower } from "@hukuk/tr-text";
import type { Atif, AtifDurum } from "./atif.ts";
import type { CorpusPort } from "./ports.ts";
import { kimlikNormalize } from "./render.ts";

/**
 * Quantity-extraction fold: keep `%`, `.`, `,` (unlike foldNormalized) so
 * "10%", "2,5 yıl", "1.000 TL" survive; map both `%10` and `10%` to `yuzde N`.
 */
function foldSayi(metin: string): string {
  let s = trFold(trLower(metin.normalize("NFKC")));
  s = s.replace(/%\s*(?=\d)/g, "yuzde ");
  s = s.replace(/(\d+(?:[.,]\d+)?)\s*%/g, "yuzde $1");
  s = s.replace(/[^\p{L}\p{N}'%\s.,]/gu, " ");
  return s.replace(/\s+/g, " ").trim();
}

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

/** Normalize "1.000,50" / "1 000" / "10,5" to a comparable digit string. */
function sayiNormalize(ham: string): string {
  const t = ham.replace(/\s+/g, "");
  if (/,\d{1,2}$/.test(t) || /\.\d{3}/.test(t)) {
    return t.replace(/\./g, "").replace(",", ".");
  }
  return t.replace(",", ".");
}

function takvimYiliMi(n: string): boolean {
  const tam = n.split(".")[0]!;
  return /^(1[0-9]{3}|20[0-9]{2})$/.test(tam);
}

/**
 * Legal quantities that hallucinations invent: duration, percent, TL amount.
 * Bare article numbers ("m.11") are deliberately excluded.
 */
export function hukukiSayilar(metin: string): string[] {
  const f = foldSayi(metin);
  const out = new Set<string>();
  for (const m of f.matchAll(/yuzde\s+(\d+(?:[.,]\d+)?)/g)) {
    out.add(`pct:${sayiNormalize(m[1]!)}`);
  }
  for (const m of f.matchAll(/(\d+(?:[.,]\d+)?)\s*(yil\w*|gun\w*|ay\w*|hafta\w*)\b/g)) {
    const hamBirim = m[2]!;
    const n = sayiNormalize(m[1]!);
    // "2023 yılında" / "2023 yılın" — calendar, not a duration claim
    if (takvimYiliMi(n) && /^yil(inda|in|i)$/.test(hamBirim)) continue;
    const birim = hamBirim.startsWith("yil")
      ? "yil"
      : hamBirim.startsWith("gun")
        ? "gun"
        : hamBirim.startsWith("hafta")
          ? "hafta"
          : hamBirim.startsWith("ay")
            ? "ay"
            : hamBirim;
    // "aylik" ok; avoid matching "ayni" (same) after a digit — rare; require ay length ≤ 5
    if (birim === "ay" && hamBirim.length > 5) continue;
    out.add(`dur:${n}:${birim}`);
  }
  for (const m of f.matchAll(
    /(\d{1,3}(?:[.\s]\d{3})*(?:,\d+)?|\d+(?:[.,]\d+)?)\s*(?:tl|try|lira)\b/g,
  )) {
    out.add(`tl:${sayiNormalize(m[1]!)}`);
  }
  return [...out];
}

function sayiEtiket(token: string): string {
  const [tur, a, b] = token.split(":");
  if (tur === "pct") return `%${a}`;
  if (tur === "tl") return `${a} TL`;
  if (tur === "dur") {
    const birim = b === "yil" ? "yıl" : b === "gun" ? "gün" : b === "ay" ? "ay" : b === "hafta" ? "hafta" : b;
    return `${a} ${birim}`;
  }
  return token;
}

/** Tokens present in the claim but absent from the folded source. */
export function eksikHukukiSayilar(cumle: string, kaynak: string): string[] {
  const src = new Set(hukukiSayilar(kaynak));
  return hukukiSayilar(cumle).filter((t) => !src.has(t));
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
    const kaynak = p.pencereler.join("\n");
    const eksik = eksikHukukiSayilar(a.cumle, kaynak);
    if (eksik.length > 0) {
      return {
        ham: a.cumle,
        tur: p.tur,
        kimlik: id,
        durum: "SAYI_UYUSMUYOR" as AtifDurum,
        aciklama: asofUyari
          ? `alıntıdaki sayı(lar) güncel metinde yok: ${eksik.map(sayiEtiket).join(", ")} (${asofUyari})`
          : `alıntıdaki sayı(lar) korpus metninde yok: ${eksik.map(sayiEtiket).join(", ")} (süre/oran/tutar; L0/L1 veya madde tarandı)`,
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

/** Claim window = same sentence after the citation (stop at . ! ? or newline). */
export function atifSonrasiCumle(metin: string, atifSonu: number): string {
  const tail = metin.slice(atifSonu);
  const m = /^[\s,;:]*(.*?)(?=[.!?\n]|$)/s.exec(tail);
  const cumle = (m?.[1] ?? "").trim();
  return cumle.length > 200 ? cumle.slice(0, 200) : cumle;
}

/**
 * After existence-only citation extract: if the sentence after a DOGRU madde
 * citation invents a duration/amount/% absent from the article, flag it.
 * Repeated identical `ham` strings advance through the source so each keeps
 * its own claim window.
 */
export function maddeAtifSayiDenetimi(corpus: CorpusPort, metin: string, atiflar: Atif[]): Atif[] {
  let aramaBas = 0;
  return atiflar.map((a) => {
    if (a.durum !== "DOGRU" || a.tur !== "madde" || !a.kimlik) return a;
    const id = a.kimlik.split("@")[0]!;
    const m = corpus.maddeGetir(id);
    if (!m?.metin?.trim()) return a;
    let i = metin.indexOf(a.ham, aramaBas);
    if (i < 0) i = metin.indexOf(a.ham);
    if (i < 0) return a;
    aramaBas = i + a.ham.length;
    const pencereMetin = atifSonrasiCumle(metin, aramaBas);
    if (!pencereMetin) return a;
    const eksik = eksikHukukiSayilar(pencereMetin, m.metin);
    if (eksik.length === 0) return a;
    return {
      ...a,
      durum: "SAYI_UYUSMUYOR" as AtifDurum,
      aciklama: `atıf sonrası iddiadaki sayı(lar) madde metninde yok: ${eksik.map(sayiEtiket).join(", ")}`,
    };
  });
}

const ISARET: Record<string, string> = {
  DOGRU: "✓ DOĞRU",
  ICERIK_UYUSMUYOR: "✗ İÇERİK UYUŞMUYOR",
  SAYI_UYUSMUYOR: "✗ SAYI UYUŞMUYOR",
  PAKET_DISI: "⚠ PAKET DIŞI",
  KAPSAM: "? KAPSAM DIŞI",
  YOK: "✗ YOK",
  MULGA: "⚠ MÜLGA",
  MULGA_KANUN: "⚠ MÜLGA KANUN",
};

export function alintiRaporu(atiflar: Atif[], whitelistVar = false): string {
  const dogru = atiflar.filter((a) => a.durum === "DOGRU").length;
  const uyusmaz = atiflar.filter((a) => a.durum === "ICERIK_UYUSMUYOR").length;
  const sayi = atiflar.filter((a) => a.durum === "SAYI_UYUSMUYOR").length;
  const paket = atiflar.filter((a) => a.durum === "PAKET_DISI").length;
  const satirlar = atiflar.map(
    (a) => `${ISARET[a.durum] ?? a.durum} ${a.kimlik ?? "-"} | "${a.ham.slice(0, 80)}" | ${a.aciklama}`,
  );
  const wl = whitelistVar
    ? " Whitelist: yalnız paket.okunan kimlikleri otorite sayılır."
    : " Whitelist yok — paket verilmedi; denetim tavsiye niteliğindedir.";
  const sayiNot = sayi > 0 ? `, ${sayi} sayı uyuşmuyor` : "";
  return [
    `ALINTI DENETİMİ ${atiflar.length} alıntı: ${dogru} doğru, ${uyusmaz} içerik uyuşmuyor${sayiNot}, ${paket} paket dışı`,
    ...satirlar,
    `NOT Deterministik alt dize eşleşmesidir; L0 ve L1 ayrı tarandı; L2/L3 yoksa karar alıntıları L0/L1 ile sınırlıdır. Süre/oran/tutar iddiası kaynakta yoksa SAYI UYUŞMUYOR.${wl}`,
  ].join("\n");
}
