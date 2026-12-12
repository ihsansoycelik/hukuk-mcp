/**
 * @hukuk/schema — the single source of truth for the MCP tool surface.
 *
 * Every tool parameter lives here. Tool descriptions are kept to one sentence
 * because they are paid for on every single model turn; parameter semantics
 * belong in the field descriptions, not in prose.
 */
import { z } from "zod";

/* ----------------------------- ontology ----------------------------- */

export const TalepTuru = z.enum([
  "iade",
  "degisim",
  "onarim",
  "indirim",
  "tazminat",
  "iptal",
  "bilgi",
]);

export const KullaniciRolu = z.enum(["tuketici", "satici", "diger"]);

export const KarsiTaraf = z.enum(["bireysel", "sirket", "banka", "kamu", "platform"]);

/* ------------------------------ tools ------------------------------- */

/**
 * Client-owned research package (HTTP-stateless round-trip; PLAN-BURO A4).
 * Structured form lives in tool *output*; wire input is a JSON string so the
 * nested object is not paid 4× on every tools/list turn (ADR-007).
 */
export const ArastirmaPaketi = z.object({
  okunan: z.array(z.string()).default([]),
  aday: z.array(z.string()).default([]),
  as_of: z.string().nullable().optional(),
  aktif_surum: z.string(),
});
export type ArastirmaPaketi = z.infer<typeof ArastirmaPaketi>;

/** tools/list wire form — parse with `paketCoz`. No .describe(): field is paid 4×. */
export const ArastirmaPaketiJson = z.string().optional();

/** Accept JSON string or object (tests / structured callers). */
export function paketCoz(ham: unknown): ArastirmaPaketi | undefined {
  if (ham == null || ham === "") return undefined;
  if (typeof ham === "string") return ArastirmaPaketi.parse(JSON.parse(ham));
  return ArastirmaPaketi.parse(ham);
}

export const HukukSorInput = z.object({
  ozet: z.string().max(4000),
  talep: TalepTuru.optional(),
  olay_tarihi: z.string().optional(),
  bugun: z.string().optional(),
  tutar_tl: z.number().nonnegative().optional(),
  prim_gun_sayisi: z.number().int().nonnegative().optional(),
  /**
   * GSS prim zamanaşımı (5510): prim ödemesinin son günü.
   * Verilmezse `gss_prim_zamanasimi` dürüstçe eksik olgu döner (PLAN-TR P0-D).
   */
  odeme_suresi_son: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  kullanici_rolu: KullaniciRolu.optional(),
  karsi_taraf: KarsiTaraf.optional(),
  urun_hizmet: z.string().optional(),
  /** vatandas = sade dil; buro = dayanak yoğun (PLAN-BURO A3 / ADR-007) */
  mod: z.enum(["vatandas", "buro"]).default("vatandas"),
  /** JSON string of ArastirmaPaketi (tools/list budget) */
  paket_onceki: ArastirmaPaketiJson,
  butce: z.number().int().min(300).max(4000).default(1500),
});
export type HukukSorInput = z.infer<typeof HukukSorInput>;

export const DerinlesInput = z.object({
  id: z.string(),
  seviye: z.enum(["L0", "L1", "L2", "L3"]).default("L1"),
  /** olay / inceleme tarihi (ISO); id@tarih ekinin üstüne yazar (PLAN-BURO A1) */
  as_of: z.string().regex(/^\d{4}-\d{2}-\d{2}/).optional(),
  paket_onceki: ArastirmaPaketiJson,
  butce: z.number().int().min(200).max(4000).default(900),
});
export type DerinlesInput = z.infer<typeof DerinlesInput>;

export const AraInput = z.object({
  sorgu: z.string(),
  alan: z.string().optional(),
  mahkeme: z.array(z.string()).max(4).optional(),
  yil: z.tuple([z.number().int(), z.number().int()]).optional(),
  sonuc: z.array(z.string()).max(4).optional(),
  limit: z.number().int().min(1).max(10).default(5),
  paket_onceki: ArastirmaPaketiJson,
  butce: z.number().int().min(200).max(3000).default(800),
});
export type AraInput = z.infer<typeof AraInput>;

export const HesaplaInput = z.object({
  kural: z.string().describe("gorevli_merci{uyusmazlik_degeri_tl,basvuru_tarihi} | ayip_zamanasimi{teslim_tarihi,dava_tarihi} | cayma_suresi{teslim_tarihi} | arabuluculuk_dava_sarti{uyusmazlik_degeri_tl,dava_tarihi} | issizlik_odenegi | sgk_saglik_hakki{isten_cikis_tarihi,son_bir_yil_prim_gun} | sure_son_gun{baslangic,sure_degeri,sure_birimi} | yasal_faiz; tarihler YYYY-MM-DD"),
  girdiler: z.record(z.string(), z.unknown()),
});
export type HesaplaInput = z.infer<typeof HesaplaInput>;

export const AlintiGirdi = z.object({
  kimlik: z.string().trim().min(1),
  cumle: z.string().trim().min(1).max(2000),
});

export const DogrulaInput = z.object({
  kunye: z.string().optional(),
  metin: z.string().max(20000).optional(),
  id: z.string().optional(),
  /** JSON string of ArastirmaPaketi */
  paket: ArastirmaPaketiJson,
  /** dilekçe/memo cümleleri; L0/L1 veya madde metninde substring (PLAN-BURO B4) */
  alintilar: z.array(AlintiGirdi).max(20).optional(),
});
export type DogrulaInput = z.infer<typeof DogrulaInput>;

/* --------------------------- rule output ---------------------------- */

export interface KuralSonucu {
  sonuc: string | number | boolean | { tarih: string } | null;
  kisa: string;
  dayanak: string[];
  varsayimlar: string[];
  eksik_girdiler: string[];
  uyarilar: string[];
  parametre_surumu: string;
  onay_durumu: "uzman_onayli" | "teyit_bekliyor";
}

/* ------------------------------ cards ------------------------------- */

export interface KartBolumu {
  /** short label used in the plain-text rendering */
  etiket: string;
  /** narrative or list content, already citation-tagged */
  metin: string;
  /** token count precomputed at build time */
  token: number;
  /** 1 = most important; the budget packer fills in this order */
  oncelik: number;
}

export interface Kart {
  dugum_id: string;
  surum: number;
  durum: "taslak" | "otomatik" | "uzman_onayli" | "eskimis";
  bolumler: KartBolumu[];
  /** identity strings the card is allowed to cite */
  kaynaklar: string[];
  girdi_hash: string;
  token: number;
}

export interface DugumKaydi {
  id: string;
  ust_id: string | null;
  ad: string;
  aciklama: string;
  tetikleyiciler: string[];
  ornek_sorgular: string[];
  kurallar: string[];
  maddeler: string[];
}

/* ----------------------------- ids ---------------------------------- */

export const ID_PATTERNS = {
  /** m:6502/11, m:6502/73A, m:5510/gecici-31, m:5510/ek-1 */
  madde: /^m:\d+\/(?:\d+[A-Z]?|(?:gecici|ek)-\d+[A-Z]?)/,
  /** Yönetmelik maddesi: `y:<slug>/<madde_no>` — korpus tabanı ADR-009. */
  yonetmelik: /^y:[a-z0-9-]+\/(?:\d+[A-Z]?|(?:gecici|ek)-\d+[A-Z]?)/,
  karar: /^k:[a-z0-9-]+$/,
  dugum: /^(t|s)\//,
  arguman: /^a:/,
} as const;

export function idTuru(
  id: string,
): "madde" | "yonetmelik" | "karar" | "dugum" | "arguman" | "bilinmiyor" {
  if (ID_PATTERNS.madde.test(id)) return "madde";
  if (ID_PATTERNS.yonetmelik.test(id)) return "yonetmelik";
  if (ID_PATTERNS.karar.test(id)) return "karar";
  if (ID_PATTERNS.dugum.test(id)) return "dugum";
  if (ID_PATTERNS.arguman.test(id)) return "arguman";
  return "bilinmiyor";
}

/* ------------------------- structured output ------------------------ */
/*
 * Kept small and stable: these schemas are paid for in tools/list on every turn.
 */

const nesne = <T extends z.ZodRawShape>(shape: T) => z.object(shape);

const KuralSatiriCikti = nesne({
  kural: z.string(),
  sonuc: z.string().nullable(),
  ozet: z.string(),
  dayanak: z.array(z.string()),
  eksik: z.array(z.string()),
});

export const HukukSorCikti = nesne({
  durum: z.enum(["yanit", "belirsiz", "kapsam_disi", "hata"]),
  dugum: z.string().optional(),
  guven: z.number().optional(),
  diger_olasilik: z.string().optional(),
  kurallar: z.array(KuralSatiriCikti),
  eksik_olgular: z.array(z.string()),
  atiflar: z.array(z.string()),
  korpus: z.string(),
  /** olaydan sonra değişen dayanak maddeler (DİKKAT satırlarının yapısal ikizi) */
  uyarilar: z.array(z.string()).optional(),
  mod: z.enum(["vatandas", "buro"]).optional(),
  paket: ArastirmaPaketi.optional(),
});
export type HukukSorCikti = {
  durum: "yanit" | "belirsiz" | "kapsam_disi" | "hata";
  dugum?: string;
  guven?: number;
  diger_olasilik?: string;
  kurallar: Array<{ kural: string; sonuc: string | null; ozet: string; dayanak: string[]; eksik: string[] }>;
  eksik_olgular: string[];
  atiflar: string[];
  korpus: string;
  uyarilar?: string[];
  mod?: "vatandas" | "buro";
  paket?: ArastirmaPaketi;
};

export const HesaplaCikti = nesne({
  kural: z.string(),
  sonuc: z.union([z.string(), z.number(), z.boolean()]).nullable(),
  ozet: z.string(),
  dayanak: z.array(z.string()),
  varsayimlar: z.array(z.string()),
  eksik: z.array(z.string()),
  /** olaydan sonra değişen dayanak maddeler (varsa) */
  uyarilar: z.array(z.string()).optional(),
  parametre_surumu: z.string(),
});
export type HesaplaCikti = z.infer<typeof HesaplaCikti>;

export const DogrulaCikti = nesne({
  atiflar: z.array(
    nesne({
      ham: z.string(),
      tur: z.enum(["madde", "yonetmelik", "karar", "kanun", "dugum"]),
      kimlik: z.string().nullable(),
      durum: z.enum([
        "DOGRU",
        "MULGA",
        "YOK",
        "KAPSAM",
        "MULGA_KANUN",
        "PAKET_DISI",
        "ICERIK_UYUSMUYOR",
        /** Claimed duration/amount/% near a citation is absent from the cited text (Korean NUMBER_MISMATCH pattern, TR-only). */
        "SAYI_UYUSMUYOR",
      ]),
      aciklama: z.string(),
      uyari: z.string().optional(),
    }),
  ),
  ozet: nesne({
    dogru: z.number(),
    mulga: z.number(),
    yok: z.number(),
    kapsam: z.number(),
    mulga_kanun: z.number(),
    paket_disi: z.number().optional(),
    icerik_uyusmuyor: z.number().optional(),
    sayi_uyusmuyor: z.number().optional(),
  }),
});
export type DogrulaCikti = z.infer<typeof DogrulaCikti>;
