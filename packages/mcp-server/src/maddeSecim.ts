/**
 * Statute-article query helpers (pure, no I/O): generic-word list, rare-term
 * selection and a small RRF merge. Used by CorpusAdaptor.maddeAra.
 */
import { ftsKey } from "@hukuk/tr-text";

/**
 * Procedural words that open almost every case summary. They match thousands
 * of articles and carry no topic signal. Defined once here and stemmed with
 * the same ftsKey as the index so the comparison is stem against stem.
 */
export const GENEL_HUKUK_KELIMELERI = [
  "davacı", "davalı", "vekil", "dava", "mahkeme", "karar", "talep",
  "hüküm", "temyiz", "istinaf", "dosya", "gerekçe", "taraf",
];

export const GENEL_KOKLER: ReadonlySet<string> = new Set(
  GENEL_HUKUK_KELIMELERI.flatMap((k) => ftsKey(k).split(" ").filter(Boolean)),
);

/** Distinct query stems in first-seen order. */
export function sorguKokleri(sorgu: string): string[] {
  return [...new Set(ftsKey(sorgu).split(" ").filter(Boolean))];
}

/**
 * Pick up to `en` stems with the lowest document frequency: stems with df 0
 * and generic legal stems are dropped. Ties keep query order.
 */
export function nadirKokSec(kokler: string[], df: (kok: string) => number, en = 8): string[] {
  const adaylar: { k: string; df: number; i: number }[] = [];
  kokler.forEach((k, i) => {
    if (GENEL_KOKLER.has(k)) return;
    const d = df(k);
    if (d > 0) adaylar.push({ k, df: d, i });
  });
  adaylar.sort((a, b) => a.df - b.df || a.i - b.i);
  return adaylar.slice(0, en).map((a) => a.k);
}

const tirnak = (t: string): string => `"${t.replace(/"/g, "")}"`;

/** FTS5 expressions for a selection (rarest first): AND of the top 3, OR of all. */
export function nadirSorgulari(secim: string[]): { and: string | null; or: string | null } {
  if (secim.length === 0) return { and: null, or: null };
  return {
    and: secim.length >= 2 ? secim.slice(0, 3).map(tirnak).join(" AND ") : null,
    or: secim.map(tirnak).join(" OR "),
  };
}

/** Reciprocal rank fusion (k=60) over ranked id lists; first list wins ties. */
export function rrfIdBirlestir(listeler: string[][], limit: number, k = 60): string[] {
  const puan = new Map<string, number>();
  const ilk = new Map<string, number>();
  let sira = 0;
  for (const liste of listeler) {
    liste.forEach((id, i) => {
      puan.set(id, (puan.get(id) ?? 0) + 1 / (k + i + 1));
      if (!ilk.has(id)) ilk.set(id, sira++);
    });
  }
  return [...puan.keys()]
    .sort((a, b) => puan.get(b)! - puan.get(a)! || ilk.get(a)! - ilk.get(b)!)
    .slice(0, limit);
}

/** Article ids cited as [m:...] in text, in order of first appearance. */
export function kartMaddeleri(kaynaklar: string[], metinler: string[]): string[] {
  const out: string[] = [];
  const ekle = (id: string): void => {
    if (!out.includes(id)) out.push(id);
  };
  for (const k of kaynaklar) if (k.startsWith("m:")) ekle(k);
  for (const m of metinler) for (const x of m.matchAll(/\[(m:[^\]\s]+)\]/g)) ekle(x[1]!);
  return out;
}
