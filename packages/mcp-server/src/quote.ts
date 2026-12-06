/**
 * Quote verify (PLAN-BURO B4) + SAYI_UYUSMUYOR (TR NUMBER_MISMATCH).
 *
 * Flow for an alıntı: window missing → KAPSAM/ICERIK; contiguous fold match →
 * DOGRU; else missing süre/%/TL → SAYI; else ICERIK. For metin citations,
 * only the sentence after a DOGRU madde is checked for invented quantities.
 */
import { foldNormalized, trFold, trLower } from "@hukuk/tr-text";
import { atiflariCikar, type Atif, type AtifDurum } from "./atif.ts";
import { paketDisiIsle } from "./paket.ts";
import type { CorpusPort } from "./ports.ts";
import { kimlikNormalize } from "./render.ts";

export interface AlintiGirdi {
  kimlik: string;
  cumle: string;
}

const MIN_ALINTI = 8;
const BIRIM: Record<string, string> = { yil: "yıl", gun: "gün", ay: "ay", hafta: "hafta" };

/** Keep % . , for quantities; map %10 and 10% → "yuzde N". */
function foldSayi(metin: string): string {
  return trFold(trLower(metin.normalize("NFKC")))
    .replace(/%\s*(?=\d)/g, "yuzde ")
    .replace(/(\d+(?:[.,]\d+)?)\s*%/g, "yuzde $1")
    .replace(/[^\p{L}\p{N}'%\s.,]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** "1.000,50" / "10,5" → comparable digit string. */
function normSayi(ham: string): string {
  const t = ham.replace(/\s+/g, "");
  if (/,\d{1,2}$/.test(t) || /\.\d{3}/.test(t)) return t.replace(/\./g, "").replace(",", ".");
  return t.replace(",", ".");
}

function birimKok(s: string): string | null {
  if (s.startsWith("yil")) return "yil";
  if (s.startsWith("gun")) return "gun";
  if (s.startsWith("hafta")) return "hafta";
  if (s.startsWith("ay") && s.length <= 5) return "ay"; // aylik ok; ayni değil
  return null;
}

/** Legal quantities only (süre / % / TL). Bare "m.11" excluded. */
export function hukukiSayilar(metin: string): string[] {
  const f = foldSayi(metin);
  const out = new Set<string>();
  for (const m of f.matchAll(/yuzde\s+(\d+(?:[.,]\d+)?)/g)) out.add(`pct:${normSayi(m[1]!)}`);
  for (const m of f.matchAll(/(\d+(?:[.,]\d+)?)\s*(yil\w*|gun\w*|ay\w*|hafta\w*)\b/g)) {
    const n = normSayi(m[1]!);
    const ham = m[2]!;
    // 2023 yılında → takvim, süre değil
    if (/^(1\d{3}|20\d{2})$/.test(n.split(".")[0]!) && /^yil(inda|in|i)$/.test(ham)) continue;
    const kok = birimKok(ham);
    if (kok) out.add(`dur:${n}:${kok}`);
  }
  for (const m of f.matchAll(
    /(\d{1,3}(?:[.\s]\d{3})*(?:,\d+)?|\d+(?:[.,]\d+)?)\s*(?:tl|try|lira)\b/g,
  )) {
    out.add(`tl:${normSayi(m[1]!)}`);
  }
  return [...out];
}

function etiket(token: string): string {
  const [tur, a, b] = token.split(":");
  if (tur === "pct") return `%${a}`;
  if (tur === "tl") return `${a} TL`;
  if (tur === "dur") return `${a} ${BIRIM[b!] ?? b}`;
  return token;
}

export function eksikHukukiSayilar(cumle: string, kaynak: string): string[] {
  const src = new Set(hukukiSayilar(kaynak));
  return hukukiSayilar(cumle).filter((t) => !src.has(t));
}

export function alintiVarMi(kaynak: string, cumle: string): boolean {
  const q = foldNormalized(cumle);
  return q.length >= MIN_ALINTI && foldNormalized(kaynak).includes(q);
}

function pencereler(corpus: CorpusPort, kimlikHam: string): {
  tur: Atif["tur"];
  metinler: string[];
  varMi: boolean;
  asof?: string;
} {
  const [kok, asof] = kimlikNormalize(kimlikHam).split("@");
  const id = kok ?? kimlikHam;
  if (id.startsWith("m:")) {
    const m = corpus.maddeGetir(id, asof);
    return { tur: "madde", metinler: m?.metin?.trim() ? [m.metin] : [], varMi: Boolean(m), asof };
  }
  if (id.startsWith("k:")) {
    const k = corpus.kararGetir(id);
    return {
      tur: "karar",
      metinler: k ? [k.l1, k.l0].filter((s): s is string => Boolean(s?.trim())) : [],
      varMi: Boolean(k),
    };
  }
  if (id.startsWith("t/") || id.startsWith("s/")) {
    const kart = corpus.kartGetir(id);
    return {
      tur: "dugum",
      metinler: kart ? kart.bolumler.map((b) => b.metin).filter((s) => s.trim()) : [],
      varMi: Boolean(kart),
    };
  }
  return { tur: "madde", metinler: [], varMi: false };
}

function atif(
  ham: string,
  tur: Atif["tur"],
  kimlik: string,
  durum: AtifDurum,
  aciklama: string,
  uyari?: string,
): Atif {
  return { ham, tur, kimlik, durum, aciklama, ...(uyari ? { uyari } : {}) };
}

export function alintiDogrula(corpus: CorpusPort, alintilar: AlintiGirdi[]): Atif[] {
  return alintilar.map((a) => {
    const id = kimlikNormalize(a.kimlik).split("@")[0]!;
    const p = pencereler(corpus, a.kimlik);
    const asof = p.asof
      ? `as_of=${p.asof}: eski metin korpusta yok; yalnız güncel metin kontrol edildi`
      : undefined;
    if (!p.varMi) return atif(a.cumle, p.tur, id, "KAPSAM", "kimlik korpusta yok; alıntı doğrulanamadı");
    if (!p.metinler.length) {
      return atif(a.cumle, p.tur, id, "ICERIK_UYUSMUYOR", "kimlik korpusta var ama L0/L1 veya madde metni yok; alıntı doğrulanamadı", asof);
    }
    if (p.metinler.some((m) => alintiVarMi(m, a.cumle))) {
      return atif(
        a.cumle,
        p.tur,
        id,
        "DOGRU",
        asof ? `alıntı güncel pencerede bulundu (${asof})` : "alıntı korpus penceresinde bulundu (L0/L1 veya madde metni)",
        asof,
      );
    }
    const eksik = eksikHukukiSayilar(a.cumle, p.metinler.join("\n"));
    if (eksik.length) {
      const liste = eksik.map(etiket).join(", ");
      return atif(
        a.cumle,
        p.tur,
        id,
        "SAYI_UYUSMUYOR",
        asof
          ? `alıntıdaki sayı(lar) güncel metinde yok: ${liste} (${asof})`
          : `alıntıdaki sayı(lar) korpus metninde yok: ${liste} (süre/oran/tutar; L0/L1 veya madde tarandı)`,
        asof,
      );
    }
    return atif(
      a.cumle,
      p.tur,
      id,
      "ICERIK_UYUSMUYOR",
      asof
        ? `alıntı güncel metinde yok (${asof})`
        : "alıntı korpus metninde yok (yalnız L0/L1 veya madde metni tarandı; tam metin yok)",
      asof,
    );
  });
}

/** Sentence after citation offset (ends at . ! ? or newline). */
export function atifSonrasiCumle(metin: string, atifSonu: number): string {
  const m = /^[\s,;:]*(.*?)(?=[.!?\n]|$)/s.exec(metin.slice(atifSonu));
  return (m?.[1] ?? "").trim().slice(0, 200);
}

/**
 * Invented süre/%/TL in the sentence after a DOGRU madde → SAYI_UYUSMUYOR.
 * Skips non-DOGRU (e.g. PAKET_DISI). Advances offset for repeated identical ham.
 */
export function maddeAtifSayiDenetimi(corpus: CorpusPort, metin: string, atiflar: Atif[]): Atif[] {
  let bas = 0;
  return atiflar.map((a) => {
    if (a.durum !== "DOGRU" || a.tur !== "madde" || !a.kimlik) return a;
    const madde = corpus.maddeGetir(a.kimlik.split("@")[0]!);
    if (!madde?.metin?.trim()) return a;
    let i = metin.indexOf(a.ham, bas);
    if (i < 0) i = metin.indexOf(a.ham);
    if (i < 0) return a;
    bas = i + a.ham.length;
    const iddia = atifSonrasiCumle(metin, bas);
    if (!iddia) return a;
    const eksik = eksikHukukiSayilar(iddia, madde.metin);
    if (!eksik.length) return a;
    return atif(a.ham, a.tur, a.kimlik, "SAYI_UYUSMUYOR", `atıf sonrası iddiadaki sayı(lar) madde metninde yok: ${eksik.map(etiket).join(", ")}`, a.uyari);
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
  const n = (d: string) => atiflar.filter((a) => a.durum === d).length;
  const wl = whitelistVar
    ? " Whitelist: yalnız paket.okunan kimlikleri otorite sayılır."
    : " Whitelist yok — paket verilmedi; denetim tavsiye niteliğindedir.";
  const sayi = n("SAYI_UYUSMUYOR");
  return [
    `ALINTI DENETİMİ ${atiflar.length} alıntı: ${n("DOGRU")} doğru, ${n("ICERIK_UYUSMUYOR")} içerik uyuşmuyor${sayi ? `, ${sayi} sayı uyuşmuyor` : ""}, ${n("PAKET_DISI")} paket dışı`,
    ...atiflar.map((a) => `${ISARET[a.durum] ?? a.durum} ${a.kimlik ?? "-"} | "${a.ham.slice(0, 80)}" | ${a.aciklama}`),
    `NOT Deterministik alt dize eşleşmesidir; L0 ve L1 ayrı tarandı; L2/L3 yoksa karar alıntıları L0/L1 ile sınırlıdır. Süre/oran/tutar iddiası kaynakta yoksa SAYI UYUŞMUYOR.${wl}`,
  ].join("\n");
}

/**
 * dogrula(metin) pipeline: extract → whitelist (PAKET_DISI) → madde SAYI check.
 * Single entry so server and tests share the same order.
 */
export function metinDogrula(corpus: CorpusPort, metin: string, okunan?: string[] | null): Atif[] {
  return maddeAtifSayiDenetimi(corpus, metin, paketDisiIsle(atiflariCikar(metin, corpus), okunan));
}
