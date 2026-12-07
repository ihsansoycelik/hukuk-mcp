/**
 * Korpus bütünlük kontrolü — boş/eksik DB ile "çalışıyor gibi" yayınlanmayı keser.
 *
 * Üç profil:
 *   acilis  — sunucu açılışı: dosya açılır mı, sürüm/temel tablolar var mı
 *   fixture — CI fixture.db: küçük ama sözleşmeli satır tabanları
 *   yayin   — npm/mcpb paketi: gerçek korpus tabanları (README ölçeği alt sınırı)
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
  karar_atifZorunlu: boolean;
  ust_incelemeZorunlu: boolean;
  surumZorunlu: boolean;
}

const TABAN: Record<KorpusProfil, Taban> = {
  // Açılış: boş dosya / şemasız DB'yi reddet; küçük test DB'lerine izin ver.
  acilis: {
    minBayt: 1,
    mevzuat: 0,
    madde: 0,
    karar: 0,
    dugum: 1,
    kart: 0,
    kural_parametre: 0,
    madde_degisiklik: 0,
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
    karar_atifZorunlu: true,
    ust_incelemeZorunlu: true,
    surumZorunlu: true,
  },
  // Yayın tabanı: ölçülmüş korpus ölçeğinin altına düşmeyi yayın kapısında yakala.
  // (README: 14 kanun / 5.266 madde / 3.018 karar — burada bilinçli alt sınır.)
  yayin: {
    minBayt: 1_000_000,
    mevzuat: 14,
    madde: 5_000,
    karar: 200,
    dugum: 60,
    kart: 40,
    kural_parametre: 50,
    madde_degisiklik: 1,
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

export function korpusSay(yol: string): KorpusSayim {
  if (!existsSync(yol)) {
    throw new Error(`korpus dosyası yok: ${yol}`);
  }
  const boyutBayt = statSync(yol).size;
  if (boyutBayt === 0) {
    return {
      yol,
      boyutBayt: 0,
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
    };
  }
  const db = new DatabaseSync(yol, { readOnly: true });
  try {
    const sayTablo = (ad: string): number => (tabloVar(db, ad) ? say(db, `SELECT count(*) AS n FROM ${ad}`) : 0);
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
      karar_atif: tabloVar(db, "karar_atif") ? say(db, "SELECT count(*) AS n FROM karar_atif") : null,
      ust_inceleme: tabloVar(db, "ust_inceleme") ? say(db, "SELECT count(*) AS n FROM ust_inceleme") : null,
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
    for (const id of FIXTURE_KIMLIKLER.maddeler) {
      const varMi = db.prepare("SELECT 1 AS v FROM madde WHERE id = ?").get(id) as { v: number } | undefined;
      if (!varMi) hatalar.push(`fixture madde eksik: ${id}`);
    }
    for (const id of FIXTURE_KIMLIKLER.kararlar) {
      const varMi = db.prepare("SELECT 1 AS v FROM karar WHERE id = ?").get(id) as { v: number } | undefined;
      if (!varMi) hatalar.push(`fixture karar eksik: ${id}`);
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
      sayim: {
        yol,
        boyutBayt: 0,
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
      },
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
      sayim: {
        yol,
        boyutBayt: existsSync(yol) ? statSync(yol).size : 0,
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
      },
      ozetHash: "yok",
      hatalar: [`korpus açılamadı: ${err instanceof Error ? err.message : String(err)}`],
    };
  }

  const t = TABAN[profil];
  if (sayim.boyutBayt < t.minBayt) {
    hatalar.push(`dosya boyutu ${sayim.boyutBayt} < ${t.minBayt} bayt (${profil})`);
  }
  if (t.surumZorunlu && !sayim.surum) hatalar.push("meta.surum yok");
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
  if (t.karar_atifZorunlu && sayim.karar_atif === null) hatalar.push("karar_atif tablosu yok");
  if (t.ust_incelemeZorunlu && sayim.ust_inceleme === null) hatalar.push("ust_inceleme tablosu yok");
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
