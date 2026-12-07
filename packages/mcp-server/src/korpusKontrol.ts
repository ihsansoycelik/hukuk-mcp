/**
 * Korpus bütünlük kontrolü — boş/eksik DB ile "çalışıyor gibi" yayınlanmayı keser.
 *
 * Üç profil:
 *   acilis  — sunucu açılışı: Corpus'un ihtiyaç duyduğu şema + sürüm
 *   fixture — CI fixture.db: küçük ama sözleşmeli satır tabanları + golden kimlikler
 *   yayin   — npm/mcpb paketi: gerçek korpus tabanları (BELGE: bu dosyadaki TABAN.yayin)
 *
 * Satır sayıları + meta.surum bir özet üretir; fixture için sabit kimlikler de doğrulanır.
 */
import { createHash } from "node:crypto";
import { existsSync, statSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

export type KorpusProfil = "acilis" | "fixture" | "yayin";

export interface KorpusSayim {
  yol: string;
  boyutBayt: number;
  surum: string | null;
  mevzuat: number;
  madde: number;
  karar: number;
  dugum: number;
  kart: number;
  kural_parametre: number;
  madde_degisiklik: number;
  karar_atif: number | null;
  ust_inceleme: number | null;
  /** Şema varlığı — satır sayısı 0 olsa bile tablo mevcut olabilir. */
  tablolar: Record<string, boolean>;
}

export interface KorpusKontrolSonuc {
  ok: boolean;
  profil: KorpusProfil;
  sayim: KorpusSayim;
  ozetHash: string;
  hatalar: string[];
}

interface Taban {
  minBayt: number;
  mevzuat: number;
  madde: number;
  karar: number;
  dugum: number;
  kart: number;
  kural_parametre: number;
  madde_degisiklik: number;
  /** Corpus ctor `karar` tablosu yoksa throw eder; açılışta en az bunlar. */
  zorunluTablolar: string[];
  /** Graf tabloları zorunluysa en az bu kadar satır (boş tablo = build-graph kaçmış). */
  grafMinSatir: number;
  karar_atifZorunlu: boolean;
  ust_incelemeZorunlu: boolean;
  surumZorunlu: boolean;
}

const BOS_TABLOLAR: Record<string, boolean> = {
  meta: false,
  mevzuat: false,
  dugum: false,
  karar: false,
  madde: false,
  kart: false,
  kural_parametre: false,
  madde_degisiklik: false,
  karar_atif: false,
  ust_inceleme: false,
};

const TABAN: Record<KorpusProfil, Taban> = {
  // Açılış: boş/şemasız DB reddedilir. Corpus `karar` yoksa ctor'da patlar — burada yakala.
  acilis: {
    minBayt: 1,
    mevzuat: 0,
    madde: 0,
    karar: 0,
    dugum: 1,
    kart: 0,
    kural_parametre: 0,
    madde_degisiklik: 0,
    zorunluTablolar: ["meta", "dugum", "karar"],
    grafMinSatir: 0,
    karar_atifZorunlu: false,
    ust_incelemeZorunlu: false,
    surumZorunlu: true,
  },
  fixture: {
    minBayt: 50_000,
    mevzuat: 1,
    madde: 2,
    karar: 3,
    dugum: 40,
    kart: 10,
    kural_parametre: 1,
    madde_degisiklik: 1,
    zorunluTablolar: ["meta", "dugum", "karar", "madde", "karar_atif", "ust_inceleme"],
    grafMinSatir: 1,
    karar_atifZorunlu: true,
    ust_incelemeZorunlu: true,
    surumZorunlu: true,
  },
  // Yayın tabanı (BELGE: packages/mcp-server/src/korpusKontrol.ts TABAN.yayin).
  // README ölçülen sayılar ayrıdır (ÖLÇÜLDÜ); burası yayın kapısı alt sınırı.
  yayin: {
    minBayt: 1_000_000,
    mevzuat: 14,
    madde: 5_000,
    karar: 200,
    dugum: 60,
    kart: 40,
    kural_parametre: 50,
    madde_degisiklik: 1,
    zorunluTablolar: ["meta", "dugum", "karar", "madde", "karar_atif", "ust_inceleme"],
    grafMinSatir: 1,
    karar_atifZorunlu: true,
    ust_incelemeZorunlu: true,
    surumZorunlu: true,
  },
};

/** Fixture'ın her yeniden üretiminde bulunması gereken kimlikler (golden). */
export const FIXTURE_KIMLIKLER = {
  surum: "v-fixture.1",
  maddeler: ["m:6502/11", "m:6502/12"],
  kararlar: [
    "k:ygt-13hd-2013-7601-2013-16449",
    "k:bam-ist-bam-12hd-2021-77-2022-88",
    "k:ygt-3hd-2024-100-2024-200",
  ],
} as const;

function say(db: DatabaseSync, sql: string): number {
  const row = db.prepare(sql).get() as { n: number } | undefined;
  return Number(row?.n ?? 0);
}

function tabloVar(db: DatabaseSync, ad: string): boolean {
  const row = db.prepare("SELECT 1 AS v FROM sqlite_master WHERE type IN ('table','view') AND name = ?").get(ad) as
    | { v: number }
    | undefined;
  return Boolean(row?.v);
}

function metaSurum(db: DatabaseSync): string | null {
  if (!tabloVar(db, "meta")) return null;
  const row = db.prepare("SELECT v FROM meta WHERE k = 'surum'").get() as { v: string } | undefined;
  return row?.v ?? null;
}

function bosSayim(yol: string, boyutBayt: number): KorpusSayim {
  return {
    yol,
    boyutBayt,
    surum: null,
    mevzuat: 0,
    madde: 0,
    karar: 0,
    dugum: 0,
    kart: 0,
    kural_parametre: 0,
    madde_degisiklik: 0,
    karar_atif: null,
    ust_inceleme: null,
    tablolar: { ...BOS_TABLOLAR },
  };
}

export function korpusSay(yol: string): KorpusSayim {
  if (!existsSync(yol)) {
    throw new Error(`korpus dosyası yok: ${yol}`);
  }
  const boyutBayt = statSync(yol).size;
  if (boyutBayt === 0) return bosSayim(yol, 0);
  const db = new DatabaseSync(yol, { readOnly: true });
  try {
    const tablolar: Record<string, boolean> = {};
    for (const ad of Object.keys(BOS_TABLOLAR)) tablolar[ad] = tabloVar(db, ad);
    const sayTablo = (ad: string): number => (tablolar[ad] ? say(db, `SELECT count(*) AS n FROM ${ad}`) : 0);
    return {
      yol,
      boyutBayt,
      surum: metaSurum(db),
      mevzuat: sayTablo("mevzuat"),
      madde: sayTablo("madde"),
      karar: sayTablo("karar"),
      dugum: sayTablo("dugum"),
      kart: sayTablo("kart"),
      kural_parametre: sayTablo("kural_parametre"),
      madde_degisiklik: sayTablo("madde_degisiklik"),
      karar_atif: tablolar.karar_atif ? say(db, "SELECT count(*) AS n FROM karar_atif") : null,
      ust_inceleme: tablolar.ust_inceleme ? say(db, "SELECT count(*) AS n FROM ust_inceleme") : null,
      tablolar,
    };
  } finally {
    db.close();
  }
}

export function ozetHashUret(s: KorpusSayim): string {
  const ham = [
    s.surum ?? "",
    s.mevzuat,
    s.madde,
    s.karar,
    s.dugum,
    s.kart,
    s.kural_parametre,
    s.madde_degisiklik,
    s.karar_atif ?? -1,
    s.ust_inceleme ?? -1,
  ].join("|");
  return createHash("sha256").update(ham).digest("hex").slice(0, 16);
}

function fixtureKimlikHatalari(yol: string): string[] {
  const hatalar: string[] = [];
  const db = new DatabaseSync(yol, { readOnly: true });
  try {
    const surum = metaSurum(db);
    if (surum !== FIXTURE_KIMLIKLER.surum) {
      hatalar.push(`fixture meta.surum beklenen=${FIXTURE_KIMLIKLER.surum} gelen=${surum ?? "yok"}`);
    }
    if (!tabloVar(db, "madde")) {
      hatalar.push("fixture madde tablosu yok");
    } else {
      for (const id of FIXTURE_KIMLIKLER.maddeler) {
        const varMi = db.prepare("SELECT 1 AS v FROM madde WHERE id = ?").get(id) as { v: number } | undefined;
        if (!varMi) hatalar.push(`fixture madde eksik: ${id}`);
      }
    }
    if (!tabloVar(db, "karar")) {
      hatalar.push("fixture karar tablosu yok");
    } else {
      for (const id of FIXTURE_KIMLIKLER.kararlar) {
        const varMi = db.prepare("SELECT 1 AS v FROM karar WHERE id = ?").get(id) as { v: number } | undefined;
        if (!varMi) hatalar.push(`fixture karar eksik: ${id}`);
      }
    }
  } finally {
    db.close();
  }
  return hatalar;
}

export function korpusKontrol(yol: string, profil: KorpusProfil): KorpusKontrolSonuc {
  const hatalar: string[] = [];
  if (!existsSync(yol)) {
    return {
      ok: false,
      profil,
      sayim: bosSayim(yol, 0),
      ozetHash: "yok",
      hatalar: [`korpus dosyası yok: ${yol}`],
    };
  }

  let sayim: KorpusSayim;
  try {
    sayim = korpusSay(yol);
  } catch (err) {
    return {
      ok: false,
      profil,
      sayim: bosSayim(yol, existsSync(yol) ? statSync(yol).size : 0),
      ozetHash: "yok",
      hatalar: [`korpus açılamadı: ${err instanceof Error ? err.message : String(err)}`],
    };
  }

  const t = TABAN[profil];
  if (sayim.boyutBayt < t.minBayt) {
    hatalar.push(`dosya boyutu ${sayim.boyutBayt} < ${t.minBayt} bayt (${profil})`);
  }
  if (t.surumZorunlu && !sayim.surum) hatalar.push("meta.surum yok");
  for (const ad of t.zorunluTablolar) {
    if (!sayim.tablolar[ad]) hatalar.push(`zorunlu tablo yok: ${ad} (${profil})`);
  }
  const alanlar: Array<keyof Taban & keyof KorpusSayim> = [
    "mevzuat",
    "madde",
    "karar",
    "dugum",
    "kart",
    "kural_parametre",
    "madde_degisiklik",
  ];
  for (const a of alanlar) {
    const min = t[a];
    const val = sayim[a];
    if (typeof min === "number" && typeof val === "number" && val < min) {
      hatalar.push(`${a} ${val} < ${min} (${profil})`);
    }
  }
  if (t.karar_atifZorunlu) {
    if (sayim.karar_atif === null) hatalar.push("karar_atif tablosu yok");
    else if (sayim.karar_atif < t.grafMinSatir) {
      hatalar.push(`karar_atif ${sayim.karar_atif} < ${t.grafMinSatir} (${profil})`);
    }
  }
  if (t.ust_incelemeZorunlu) {
    if (sayim.ust_inceleme === null) hatalar.push("ust_inceleme tablosu yok");
    else if (sayim.ust_inceleme < t.grafMinSatir) {
      hatalar.push(`ust_inceleme ${sayim.ust_inceleme} < ${t.grafMinSatir} (${profil})`);
    }
  }
  if (profil === "fixture" && sayim.boyutBayt > 0) {
    hatalar.push(...fixtureKimlikHatalari(yol));
  }

  return {
    ok: hatalar.length === 0,
    profil,
    sayim,
    ozetHash: ozetHashUret(sayim),
    hatalar,
  };
}

/** Başarısızsa process.exit(1) ile mesaj basar; başarılıysa özeti stderr'e yazar. */
export function korpusKontrolVeyaCik(yol: string, profil: KorpusProfil): KorpusKontrolSonuc {
  const r = korpusKontrol(yol, profil);
  const ozet =
    `korpus ${profil} | surum=${r.sayim.surum ?? "yok"} | ` +
    `mevzuat=${r.sayim.mevzuat} madde=${r.sayim.madde} karar=${r.sayim.karar} ` +
    `dugum=${r.sayim.dugum} kart=${r.sayim.kart} param=${r.sayim.kural_parametre} | ` +
    `hash=${r.ozetHash} | ${r.sayim.boyutBayt} bayt`;
  if (!r.ok) {
    process.stderr.write(`[hukuk-mcp] korpus bütünlük hatası (${profil}): ${yol}\n`);
    for (const h of r.hatalar) process.stderr.write(`  - ${h}\n`);
    process.stderr.write(`  ${ozet}\n`);
    process.exit(1);
  }
  process.stderr.write(`[hukuk-mcp] ${ozet}\n`);
  return r;
}
