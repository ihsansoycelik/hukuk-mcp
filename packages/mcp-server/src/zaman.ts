/**
 * Time-awareness helpers: amendment notes (`madde_degisiklik`) shown with an
 * article, and warnings when a rule's legal basis changed after the event date.
 *
 * The corpus holds only the CURRENT text of an article. When an article changed
 * after the event, the text in force on the event date is not available; the
 * warning says so instead of guessing.
 */
import type { CorpusPort, DegisiklikKaydi } from "./ports.ts";
import { kimlikNormalize, trTarih } from "./render.ts";

/** Rule input fields that carry the date of the event itself (not "today"). */
const OLAY_ALANLARI = [
  "olay_tarihi",
  "teslim_tarihi",
  "isten_cikis_tarihi",
  "sozlesme_tarihi",
  "kaza_tarihi",
  "odeme_tarihi",
  "kurulum_tarihi",
];

const ISO = /^\d{4}-\d{2}-\d{2}/;

/** Earliest ISO event date among the given inputs, or null. Earliest = most warnings, never fewer. */
export function olayTarihiBul(girdiler: Record<string, unknown>): string | null {
  const t = OLAY_ALANLARI.map((k) => girdiler[k])
    .filter((v): v is string => typeof v === "string" && ISO.test(v))
    .map((v) => v.slice(0, 10))
    .sort();
  return t[0] ?? null;
}

/** "7392 s. K. m.6" / "KHK-684 m.8" / "AYM kararı". */
export function kanunEtiketi(d: DegisiklikKaydi, madde = true): string {
  const ek = madde && d.kanun_madde ? ` m.${d.kanun_madde}` : "";
  if (!d.kanun_no) return d.tur === "iptal" ? "AYM kararı" : d.tur;
  return /^\d+$/.test(d.kanun_no) ? `${d.kanun_no} s. K.${ek}` : `${d.kanun_no}${ek}`;
}

/** Lines for derinles: summary of the latest change plus up to 3 recent ones. */
export function degisiklikSatirlari(d: DegisiklikKaydi[]): string[] {
  if (d.length === 0) return [];
  const sirali = [...d].sort((a, b) => b.tarih.localeCompare(a.tarih));
  const son = sirali[0]!;
  const bas = `DEĞİŞİKLİK son ${trTarih(son.tarih)} (${kanunEtiketi(son)}, ${son.tur}) | toplam ${d.length}`;
  const liste = sirali
    .slice(0, 3)
    .map((x) => `- ${trTarih(x.tarih)} ${kanunEtiketi(x)} ${x.tur}${x.fikra ? ` (fıkra ${x.fikra})` : ""}`);
  return [bas, ...liste];
}

/**
 * DİKKAT lines for dayanak articles that changed after `olay` (ISO). Max 2.
 * Ids may carry an "@YYYY-MM-DD" suffix; only corpus articles (m:) are checked.
 */
export function olaySonrasiUyarilari(corpus: CorpusPort, dayanak: string[], olay: string | null): string[] {
  if (!olay || !corpus.degisiklikler) return [];
  const out: string[] = [];
  const goruldu = new Set<string>();
  for (const ham of dayanak) {
    const id = kimlikNormalize(ham).split("@")[0]!;
    if (!id.startsWith("m:") || goruldu.has(id)) continue;
    goruldu.add(id);
    const sonrasi = corpus
      .degisiklikler(id)
      .filter((d) => d.tarih > olay)
      .sort((a, b) => a.tarih.localeCompare(b.tarih));
    const d = sonrasi[0];
    if (!d) continue;
    out.push(
      `DİKKAT dayanak ${id} olaydan sonra değişti (${trTarih(d.tarih)}, ${kanunEtiketi(d, false)}); olay tarihindeki metin korpusta yok, resmî kaynaktan teyit edin.`,
    );
    if (out.length >= 2) break;
  }
  return out;
}

/**
 * Resolve as-of for derinles: explicit `as_of` wins over `id@YYYY-MM-DD`.
 * Invalid / non-ISO as_of is ignored (falls back to @suffix then null).
 */
export function asOfCoz(id: string, asOf?: string | null): { kimlik: string; asof: string | null } {
  const [kimlik, ek] = id.split("@");
  const alan = typeof asOf === "string" && ISO.test(asOf) ? asOf.slice(0, 10) : null;
  const sonek = typeof ek === "string" && ISO.test(ek) ? ek.slice(0, 10) : null;
  return { kimlik: kimlik ?? id, asof: alan ?? sonek };
}

/**
 * derinles AS_OF lines. Corpus holds current text only — never invent historical
 * wording (AGENTS.md §1.5 / PLAN-BURO A1).
 */
export function asOfUyariSatirlari(corpus: CorpusPort, maddeId: string, asof: string | null): string[] {
  if (!asof) return [];
  const id = kimlikNormalize(maddeId).split("@")[0]!;
  if (!id.startsWith("m:")) return [];
  const notlar = corpus.degisiklikler?.(id) ?? [];
  // Empty history is unknown — never present current text as date-resolved.
  if (notlar.length === 0) {
    return [
      `AS_OF ${trTarih(asof)} | değişiklik geçmişi belirsiz; güncel metin gösteriliyor — olay tarihindeki metin korpusta yok, resmî kaynaktan teyit edin`,
    ];
  }
  const sonrasi = notlar.filter((d) => d.tarih > asof).sort((a, b) => a.tarih.localeCompare(b.tarih));
  const d = sonrasi[0];
  if (!d) {
    return [
      `AS_OF ${trTarih(asof)} | bu tarihten sonra değişiklik kaydı yok (korpus notlarına göre); yine de korpus yalnız güncel metni taşır`,
    ];
  }
  return [
    `AS_OF ${trTarih(asof)} | güncel metin gösteriliyor; ${trTarih(d.tarih)} (${kanunEtiketi(d, false)}) sonrası değişti — olay tarihindeki metin korpusta yok, resmî kaynaktan teyit edin`,
  ];
}

const RG_ISARETI = /\b(?:RG|R\.G\.)\s*-\s*(\d{1,2})\/(\d{1,2})\/(\d{4})\s*-\s*(\d+)/g;

/**
 * Regulations keep no version history, but their amendment marks carry the Resmî Gazete date
 * (`(Değişik:RG-23/8/2022-31932)`). Say what changed after `asof`, from those marks only.
 */
export function yonetmelikAsOfSatirlari(metin: string, asof: string | null): string[] {
  if (!asof) return [];
  const bas = `AS_OF ${trTarih(asof)} | yönetmeliklerin sürüm geçmişi korpusta tutulmuyor; güncel hâl gösteriliyor, olay tarihindeki metni resmî kaynaktan teyit edin`;
  const isaretler = new Map<string, { tarih: string; sayi: string }>();
  for (const m of metin.matchAll(RG_ISARETI)) {
    const tarih = `${m[3]}-${m[2]!.padStart(2, "0")}-${m[1]!.padStart(2, "0")}`;
    isaretler.set(`${tarih}/${m[4]}`, { tarih, sayi: m[4]! });
  }
  if (isaretler.size === 0) return [bas, "değişiklik işareti yok; bu maddenin geçmişi belirsiz, güncel metin olay tarihindekiyle aynı olmayabilir"];
  const sonra = [...isaretler.values()].filter((d) => d.tarih > asof).sort((a, b) => a.tarih.localeCompare(b.tarih));
  if (sonra.length === 0) return [bas, "bu tarihten sonra değişiklik işareti yok (metindeki işaretlere göre)"];
  const liste = sonra.map((d) => `${trTarih(d.tarih)} (RG ${d.sayi})`).join(", ");
  return [bas, `${sonra.length} değişiklik ${trTarih(asof)} tarihinden sonra yapılmış: ${liste}`];
}
