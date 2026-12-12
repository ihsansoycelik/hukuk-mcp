/**
 * Single-id / künye resolution for `dogrula`. Returns one Atıf; caller applies
 * PAKET_DISI via `paketDisiIsle` and renders the report.
 */
import { idTuru } from "@hukuk/schema";
import { dugumBul } from "@hukuk/ontology";
import { bozulmaUyarisi, kararAdaylari, maddeYokAciklama, type Atif } from "./atif.ts";
import type { CorpusPort } from "./ports.ts";
import { trTarih } from "./render.ts";

const KAPSAM_ACIKLAMA =
  "korpusta yok; gerçek olabilir ama doğrulanamadı, resmî arama ile teyit edin";

/** Free-text künye → candidate corpus ids (best-effort, non-authoritative). */
export function kunyeToId(kunye: string): string[] {
  // BAM: same id builder as dogrula(metin) / temyiz (k:bam-…).
  if (/b[öo]lge\s+adliye/i.test(kunye)) {
    const bam = kararAdaylari(kunye);
    if (bam.length) return bam;
  }
  const s = kunye.replace(/\s+/g, " ").trim();
  const daire = /(\d+)\.\s*(hukuk|ceza)\s*dairesi/i.exec(s);
  const hgk = /hukuk\s*genel\s*kurulu/i.test(s);
  const esas = /(\d{4})\s*\/\s*(\d+)\s*e\.?/i.exec(s);
  const karar = /(\d{4})\s*\/\s*(\d+)\s*k\.?/i.exec(s);
  if (!esas) return [];
  const slug = hgk ? "hgk" : daire ? `${daire[1]}hd` : null;
  if (!slug) return [];
  const orta = `${slug}-${esas[1]}-${esas[2]}`;
  if (karar) return [`k:ygt-${orta}-${karar[1]}-${karar[2]}`, `k:emsal-${orta}-${karar[1]}-${karar[2]}`];
  return [`k:ygt-${orta}`, `k:emsal-${orta}`];
}

function kararAciklama(
  corpus: CorpusPort,
  k: { karar_id: string; daire: string | null; mahkeme: string; tarih: string; kesinlesme: string; kaynak_url: string },
  daireOnce: boolean,
): { aciklama: string; uyari?: string } {
  const uyari = bozulmaUyarisi(corpus, k.karar_id, k.mahkeme);
  const yer = daireOnce ? k.daire : k.daire || k.mahkeme;
  const aciklama = `${yer} | ${trTarih(k.tarih)} | ${k.kesinlesme} | ${k.kaynak_url}${uyari ? ` | ${uyari}` : ""}`;
  return uyari ? { aciklama, uyari } : { aciklama };
}

/** Resolve `dogrula({ id })` to a single Atıf. */
export function dogrulaId(corpus: CorpusPort, id: string): Atif {
  const [kimlik, asof] = id.split("@");
  const ham = id;
  const tur = idTuru(kimlik ?? id);

  if (tur === "karar") {
    const k = corpus.kararGetir(kimlik ?? id);
    if (!k) return { ham, tur: "karar", kimlik: kimlik ?? id, durum: "KAPSAM", aciklama: KAPSAM_ACIKLAMA };
    const { aciklama, uyari } = kararAciklama(corpus, k, false);
    return { ham, tur: "karar", kimlik: k.karar_id, durum: "DOGRU", aciklama, ...(uyari ? { uyari } : {}) };
  }

  if (tur === "madde") {
    const m = corpus.maddeGetir(kimlik ?? id, asof);
    if (!m) {
      const kanun = (kimlik ?? id).match(/^m:([^/]+)\//)?.[1] ?? "";
      return {
        ham,
        tur: "madde",
        kimlik: kimlik ?? id,
        durum: "YOK",
        aciklama: kanun ? maddeYokAciklama(corpus, kanun) : "böyle madde yok",
      };
    }
    return { ham, tur: "madde", kimlik: m.id, durum: "DOGRU", aciklama: `${m.baslik ?? ""} | ${m.kaynak_url}` };
  }

  if (tur === "dugum") {
    const d = dugumBul(kimlik ?? id);
    if (d) return { ham, tur: "dugum", kimlik: d.id, durum: "DOGRU", aciklama: `${d.ad} | yaprak=${d.yaprak}` };
    return { ham, tur: "dugum", kimlik: kimlik ?? id, durum: "YOK", aciklama: "böyle düğüm yok" };
  }

  if (tur === "yonetmelik") {
    const k = kimlik ?? id;
    // ADR-009: only rows in the corpus are confirmed; nothing is invented.
    if (asof) {
      return { ham, tur: "yonetmelik", kimlik: k, durum: "KAPSAM", aciklama: "yönetmeliklerin tarihli sürümleri korpusta tutulmuyor; yalnız güncel hâl doğrulanır, resmî kaynaktan teyit edin" };
    }
    const m = corpus.maddeGetir(k);
    if (m) return { ham, tur: "yonetmelik", kimlik: m.id, durum: "DOGRU", aciklama: `${m.baslik ?? ""} | ${m.kaynak_url}` };
    const mevzuat = k.match(/^(y:[^/]+)\//)?.[1] ?? "";
    if (mevzuat && (corpus.maddeNumaralari?.(mevzuat) ?? []).length > 0) {
      return { ham, tur: "yonetmelik", kimlik: k, durum: "YOK", aciklama: maddeYokAciklama(corpus, mevzuat) };
    }
    return { ham, tur: "yonetmelik", kimlik: k, durum: "KAPSAM", aciklama: "bu yönetmelik korpusta yok; gerçek olabilir ama doğrulanamadı, resmî arama ile teyit edin" };
  }

  return {
    ham,
    tur: id.startsWith("k:") ? "karar" : "madde",
    kimlik: null,
    durum: "KAPSAM",
    aciklama: "kimlik biçimi tanınmadı; doğrulanamadı",
  };
}

/** Resolve `dogrula({ kunye })` to a single Atıf. */
export function dogrulaKunye(corpus: CorpusPort, kunye: string, adaylar: string[]): Atif {
  if (adaylar.length === 0) {
    return { ham: kunye, tur: "karar", kimlik: null, durum: "KAPSAM", aciklama: "künye ayrıştırılamadı; doğrulanamadı" };
  }
  for (const ad of adaylar) {
    const k = corpus.kararGetir(ad);
    if (!k) continue;
    const { aciklama, uyari } = kararAciklama(corpus, k, true);
    return { ham: kunye, tur: "karar", kimlik: k.karar_id, durum: "DOGRU", aciklama, ...(uyari ? { uyari } : {}) };
  }
  return { ham: kunye, tur: "karar", kimlik: adaylar[0] ?? null, durum: "KAPSAM", aciklama: KAPSAM_ACIKLAMA };
}
