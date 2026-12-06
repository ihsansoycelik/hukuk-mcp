/**
 * Adapters — concrete implementations of the server's ports.
 *
 * Kept in one file so the orchestration stays free of storage/engine details.
 * The rules engine is loaded dynamically: if the package is absent or broken the
 * server still answers from the corpus (rules section simply disappears) instead
 * of failing to boot.
 */
import { DatabaseSync, type StatementSync } from "node:sqlite";
import { Corpus, hukukTerimleri } from "@hukuk/retrieval";
import type { AraInput } from "@hukuk/schema";
import { kartMaddeleri, nadirKokSec, nadirSorgulari, rrfIdBirlestir, sorguKokleri } from "./maddeSecim.ts";
import type { AltIncelemeSatiri, ArgumanSatiri, CorpusPort, UstIncelemeKaydi, DegisiklikKaydi, DugumAday, KararOzet, KuralPort, MaddeKaydi } from "./ports.ts";
import type { KuralSonucu } from "@hukuk/schema";
import { YONLENDIRME } from "./yonlendirme.ts";

const ARGUMAN_SUTUNLARI = "id, taraf, iddia, kabul, ret, belirleyici";

const BOS_SONUC: KuralSonucu = {
  sonuc: "belirsiz",
  kisa: "kural motoru yüklenemedi",
  dayanak: [],
  varsayimlar: [],
  eksik_girdiler: [],
  uyarilar: [],
  parametre_surumu: "yok",
  onay_durumu: "teyit_bekliyor",
};

/**
 * Defaults for the article-search toggles, chosen from eval/variants.ts (eval/results/latest.md).
 * Rare-term selection triples Recall@5 on set A over the old first-8-stems query. The lay-to-legal
 * bridge is off: it moved no set A metric and added latency. The card prior is on: neutral on set A
 * (summaries, not lay questions) but it pulls the routed card's articles into lay-question results.
 */
const MADDE_VARSAYILAN = { nadir: "1", esanlam: "0", kart: "1", nadirN: "30" };
const tirnakla = (t: string): string => `"${t.replace(/"/g, "")}"`;

class CorpusAdaptor implements CorpusPort {
  private readonly c: Corpus;
  private readonly db: DatabaseSync;
  private readonly stmtCache = new Map<string, StatementSync>();

  constructor(dbPath: string) {
    this.c = new Corpus(dbPath);
    // second, read-only connection for tables the retrieval API does not expose
    this.db = new DatabaseSync(dbPath, { readOnly: true });
  }

  private stmt(sql: string): StatementSync {
    let s = this.stmtCache.get(sql);
    if (!s) {
      s = this.db.prepare(sql);
      this.stmtCache.set(sql, s);
    }
    return s;
  }

  dugumAra(metin: string, alan?: string, limit?: number): DugumAday[] {
    return this.c.dugumAra(metin, alan, limit);
  }
  dugumGetir(id: string) {
    return this.c.dugumGetir(id);
  }
  kartGetir(dugumId: string) {
    return this.c.kartGetir(dugumId);
  }
  ara(input: AraInput & { dugum_ipucu?: string }): KararOzet[] {
    const { dugum_ipucu, ...rest } = input;
    return this.c.ara({
      ...rest,
      ...(dugum_ipucu !== undefined ? { _hedef: dugum_ipucu } : {}),
    }) as unknown as KararOzet[];
  }
  araDetay(input: AraInput & { dugum_ipucu?: string }): { hits: KararOzet[]; strateji: string; denenen: string[] } {
    const { dugum_ipucu, ...rest } = input;
    return this.c.araDetay({
      ...rest,
      ...(dugum_ipucu !== undefined ? { _hedef: dugum_ipucu } : {}),
    }) as unknown as { hits: KararOzet[]; strateji: string; denenen: string[] };
  }
  kararGetir(id: string): KararOzet | null {
    return this.c.kararGetir(id) as unknown as KararOzet | null;
  }
  maddeGetir(id: string, _tarih?: string): MaddeKaydi | null {
    return this.c.maddeGetir(id);
  }
  /**
   * Article search. Toggles (env, "0"/"1"): HUKUK_MADDE_NADIR rare-term selection,
   * HUKUK_MADDE_ESANLAM lay-to-legal bridge probe, HUKUK_MADDE_KART topic-card prior,
   * HUKUK_MADDE_NADIR_N max stems kept by the rare-term selection.
   * With all three off this is the old behaviour (first 8 stems, OR).
   */
  maddeAra(sorgu: string, limit: number): MaddeKaydi[] {
    const kokler = sorguKokleri(sorgu);
    if (kokler.length === 0) return [];
    const bayrak = (ad: string, varsayilan: string): boolean => (process.env[ad] ?? varsayilan) !== "0";
    const nadir = bayrak("HUKUK_MADDE_NADIR", MADDE_VARSAYILAN.nadir);
    const esanlam = bayrak("HUKUK_MADDE_ESANLAM", MADDE_VARSAYILAN.esanlam);
    const kart = bayrak("HUKUK_MADDE_KART", MADDE_VARSAYILAN.kart);
    const nadirN = Number(process.env.HUKUK_MADDE_NADIR_N ?? MADDE_VARSAYILAN.nadirN) || 8;
    const havuz = Math.max(limit * 3, 30);
    const snip = new Map<string, string>();
    try {
      const probe = (kk: string[]): string[] => {
        if (!nadir) return this.ftsIdler(kk.slice(0, 8).map(tirnakla).join(" OR "), havuz, snip);
        const secim = nadirKokSec(kk, (k) => this.maddeDf(k), nadirN);
        const { and, or } = nadirSorgulari(secim);
        const listeler: string[][] = [];
        if (and) listeler.push(this.ftsIdler(and, havuz, snip));
        if (or) listeler.push(this.ftsIdler(or, havuz, snip));
        return rrfIdBirlestir(listeler, havuz);
      };
      const listeler: string[][] = [probe(kokler)];
      if (esanlam) {
        const ek = hukukTerimleri(sorgu);
        if (ek) listeler.push(probe(sorguKokleri(`${sorgu} ${ek}`)));
      }
      if (kart) listeler.push(this.kartMaddeIdleri(sorgu));
      const idler = listeler.length === 1 ? listeler[0]!.slice(0, limit) : rrfIdBirlestir(listeler, limit);
      const out: MaddeKaydi[] = [];
      for (const id of idler) {
        const m = this.c.maddeGetir(id);
        if (m) out.push({ ...m, metin: snip.get(id) || m.metin.slice(0, 240) });
      }
      return out;
    } catch {
      return [];
    }
  }

  private maddeDfStmt?: StatementSync | null;
  /** document frequency of a stem in madde_fts.kok (0 when unknown) */
  private maddeDf(kok: string): number {
    if (this.maddeDfStmt === undefined) {
      try {
        this.db.exec("CREATE VIRTUAL TABLE IF NOT EXISTS temp.madde_kok USING fts5vocab('main','madde_fts','col')");
        this.maddeDfStmt = this.db.prepare("SELECT doc FROM temp.madde_kok WHERE term = ? AND col = 'kok'");
      } catch {
        this.maddeDfStmt = null;
      }
    }
    if (!this.maddeDfStmt) return 1; // no vocab: every stem looks equally rare, query order decides
    const r = this.maddeDfStmt.get(kok) as unknown as { doc: number } | undefined;
    return r?.doc ?? 0;
  }

  private ftsIdler(match: string, limit: number, snip: Map<string, string>): string[] {
    const rows = this.stmt(
      `SELECT madde_id, snippet(madde_fts, 2, '', '', '…', 20) AS snip
       FROM madde_fts WHERE kok MATCH ? ORDER BY bm25(madde_fts) LIMIT ?`,
    ).all(match, limit) as unknown as { madde_id: string; snip: string }[];
    for (const r of rows) if (!snip.has(r.madde_id)) snip.set(r.madde_id, r.snip);
    return rows.map((r) => r.madde_id);
  }

  /** Articles of the routed topic card, in card order; empty unless the router is confident. */
  private kartMaddeIdleri(sorgu: string): string[] {
    const en = this.c.dugumAra(sorgu, undefined, 1)[0];
    // Same ambiguity floor as hukuk_sor (yonlendirme.ts → YONLENDIRME_ESIKLERI).
    if (!en || en.skor < YONLENDIRME.esik) return [];
    const k = this.c.kartGetir(en.id);
    if (!k) return [];
    return kartMaddeleri(k.kaynaklar, k.bolumler.map((b) => b.metin));
  }

  maddeNumaralari(mevzuatId: string): string[] {
    try {
      return (this.stmt("SELECT madde_no FROM madde WHERE mevzuat_id = ?").all(mevzuatId) as unknown as { madde_no: string }[]).map((r) => r.madde_no);
    } catch {
      return [];
    }
  }

  degisiklikler(maddeId: string): DegisiklikKaydi[] {
    try {
      return this.stmt(
        `SELECT fikra, tur, tarih, kanun_no, kanun_madde, ham FROM madde_degisiklik
         WHERE madde_id = ? ORDER BY tarih DESC, rowid DESC`,
      ).all(maddeId) as unknown as DegisiklikKaydi[];
    } catch {
      return []; // table missing in older DBs
    }
  }

  kararAtiflari(kararId: string): string[] {
    try {
      return (
        this.stmt("SELECT madde_id FROM karar_atif WHERE karar_id = ? ORDER BY adet DESC, madde_id")
          .all(kararId) as unknown as { madde_id: string }[]
      ).map((r) => r.madde_id);
    } catch {
      return [];
    }
  }
  maddeyeDayananKararlar(maddeId: string, limit: number): string[] {
    try {
      return (
        this.stmt(
          `SELECT a.karar_id FROM karar_atif a JOIN karar k ON k.id = a.karar_id
           WHERE a.madde_id = ? ORDER BY k.tarih DESC, k.agirlik DESC, k.id LIMIT ?`,
        ).all(maddeId, limit) as unknown as { karar_id: string }[]
      ).map((r) => r.karar_id);
    } catch {
      return [];
    }
  }
  maddeyeDayananSayisi(maddeId: string): number {
    try {
      const r = this.stmt("SELECT COUNT(*) AS n FROM karar_atif WHERE madde_id = ?").get(maddeId) as unknown as { n: number };
      return r.n;
    } catch {
      return 0;
    }
  }
  ustInceleme(kararId: string): UstIncelemeKaydi | null {
    try {
      const r = this.stmt(
        `SELECT u.ust_karar_id, u.ust_sonuc FROM ust_inceleme u LEFT JOIN karar k ON k.id = u.ust_karar_id
         WHERE u.alt_karar_id = ? ORDER BY k.tarih DESC, u.ust_karar_id LIMIT 1`,
      ).get(kararId);
      return r ? { ust_karar_id: String(r["ust_karar_id"]), ust_sonuc: (r["ust_sonuc"] as string | null) ?? null } : null;
    } catch {
      return null;
    }
  }
  altInceleme(kararId: string): AltIncelemeSatiri[] {
    try {
      return this.stmt(
        `SELECT seviye, alt_daire, alt_esas, alt_karar, alt_karar_id, ust_sonuc FROM ust_inceleme
         WHERE ust_karar_id = ? ORDER BY CASE seviye WHEN 'bam' THEN 0 ELSE 1 END`,
      )
        .all(kararId)
        .map((r) => ({ ...r })) as unknown as AltIncelemeSatiri[];
    } catch {
      return [];
    }
  }

  argumanlar(dugumId: string): ArgumanSatiri[] {
    try {
      return this.stmt(
        `SELECT ${ARGUMAN_SUTUNLARI} FROM arguman WHERE dugum_id = ? ORDER BY (kabul + ret) DESC`,
      ).all(dugumId) as unknown as ArgumanSatiri[];
    } catch {
      return [];
    }
  }
  argumanGetir(id: string): ArgumanSatiri | null {
    try {
      const row = this.stmt(`SELECT ${ARGUMAN_SUTUNLARI} FROM arguman WHERE id = ?`).get(id);
      return (row as unknown as ArgumanSatiri) ?? null;
    } catch {
      return null;
    }
  }
  meta(k: string): string | null {
    return this.c.meta(k);
  }
  yayinSurumu(): string {
    return this.c.meta("surum") ?? "v0";
  }
  close(): void {
    this.stmtCache.clear();
    this.c.close();
    try {
      this.db.close();
    } catch {
      /* already closed */
    }
  }
}

export function corpusPort(dbPath: string): CorpusPort & { close(): void } {
  return new CorpusAdaptor(dbPath);
}

/**
 * Parameter reader overlay: expert-approved values in the published DB take
 * precedence over the engine's compiled-in table. Reads are year/date gated, so
 * a query about 2023 never sees a 2026 threshold.
 */
function dbOkuyucu(dbPath: string, temel: ParamLike): ParamLike & { close(): void } {
  let db: DatabaseSync | null = null;
  let stmt: StatementSync | null = null;
  try {
    db = new DatabaseSync(dbPath, { readOnly: true });
    stmt = db.prepare(
      `SELECT deger, kaynak_url, durum, gecerlilik_bas FROM kural_parametre
       WHERE kural_id = ? AND anahtar = ? AND gecerlilik_bas <= ?
         AND (gecerlilik_bit IS NULL OR gecerlilik_bit >= ?)
       ORDER BY gecerlilik_bas DESC LIMIT 1`,
    );
  } catch {
    db = null;
    stmt = null;
  }
  return {
    get(kuralId: string, anahtar: string, tarih: string) {
      if (stmt) {
        try {
          const row = stmt.get(kuralId, anahtar, tarih, tarih) as
            | { deger: string; kaynak_url: string; durum: string; gecerlilik_bas: string }
            | undefined;
          if (row) {
            let deger: unknown = row.deger;
            try {
              deger = JSON.parse(row.deger);
            } catch {
              /* plain string scalar */
            }
            return {
              deger,
              kaynak_url: row.kaynak_url,
              durum: row.durum as never,
              gecerlilik_bas: row.gecerlilik_bas,
              surum: `db@${row.gecerlilik_bas}`,
            };
          }
        } catch {
          /* fall through to the compiled table */
        }
      }
      return temel.get(kuralId, anahtar, tarih);
    },
    close() {
      stmt = null;
      if (db) {
        try {
          db.close();
        } catch {
          /* already closed */
        }
        db = null;
      }
    },
  };
}

interface ParamLike {
  get(kuralId: string, anahtar: string, tarih: string): unknown;
}

/**
 * Rules engine adapter. Dynamic so a missing/broken package degrades to
 * corpus-only answers rather than a boot failure.
 */
export async function kuralPort(dbPath?: string): Promise<KuralPort & { motorVar: boolean; close(): void }> {
  try {
    // resolved at runtime; the specifier is indirect so the server can boot
    // and typecheck even before the rules package is present
    const spec = ["@hukuk", "rules"].join("/");
    const mod = (await import(spec)) as {
      KURALLAR?: Record<string, unknown>;
      VARSAYILAN_OKUYUCU?: ParamLike;
      kuralCalistir?: (
        id: string,
        girdiler: Record<string, unknown>,
        p: ParamLike,
        bugun: string,
      ) => KuralSonucu;
    };
    const kurallar = mod.KURALLAR ?? {};
    const calistir = mod.kuralCalistir;
    const temel = mod.VARSAYILAN_OKUYUCU;
    if (!calistir || !temel) throw new Error("kuralCalistir / VARSAYILAN_OKUYUCU export missing");
    const dbOk = dbPath ? dbOkuyucu(dbPath, temel) : null;
    const okuyucu = dbOk ?? temel;
    const kuralAdlari = Object.keys(kurallar).sort();
    return {
      motorVar: true,
      varMi: (id) => Object.hasOwn(kurallar, id),
      listele: () => kuralAdlari,
      calistir: (id, girdiler, bugun) => calistir(id, girdiler, okuyucu, bugun),
      close: () => dbOk?.close(),
    };
  } catch (err) {
    const neden = err instanceof Error ? err.message : String(err);
    process.stderr.write(`[hukuk-mcp] kural motoru yok, korpus modu: ${neden}\n`);
    return {
      motorVar: false,
      varMi: () => false,
      listele: () => [],
      calistir: () => BOS_SONUC,
      close: () => {},
    };
  }
}
