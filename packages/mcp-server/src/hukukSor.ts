/**
 * hukuk_sor orchestration — routing, rules, budgeted packaging.
 *
 * Deterministic by construction: no generative model runs here. Same inputs and
 * same published snapshot always produce the same bytes.
 */
import { olaySonrasiUyarilari } from "./zaman.ts";
import { paketCoz, type HukukSorCikti, type HukukSorInput, type KuralSonucu } from "@hukuk/schema";
import { dugumBul, yapraklar } from "@hukuk/ontology";
import { analyze } from "@hukuk/tr-text";
import { paketle, tokenSay, butceyeSikistir, type Bolum } from "./budget.ts";
import { paketBirlestir } from "./paket.ts";
import type { CorpusPort, DugumAday, KuralPort } from "./ports.ts";
import {
  argumanSatiri,
  bugunISO,
  dayanakKimlikleri,
  eksikEtiket,
  hataMetni,
  kararBaglantiSatirlari,
  kararSatiri,
  ustEki,
  kuralSatiri,
  sonucDegeri,
  type HukukHatasi,
} from "./render.ts";
import { YONLENDIRME } from "./yonlendirme.ts";

export { YONLENDIRME };

/** Büro: dayanak/kurallar önde; vatandaş yolu sona (PLAN-BURO A3). */
const ONCELIK_BURO = {
  kurallar: 10,
  ozet: 15,
  dikkat: 25,
  derinles: 30,
  eksik: 40,
  kararlar: 50,
  haklar: 70,
  yol: 80,
  argumanlar: 90,
} as const;

/** First non-empty line, for büro stubs of long citizen narrative sections. */
function ilkSatir(metin: string): string {
  return metin.split("\n").map((s) => s.trim()).find(Boolean) ?? metin.trim();
}

/**
 * Below this score the router has found nothing meaningful. Offering three
 * near-zero options would look like a choice but carry no information, so we
 * return DUGUM_BULUNAMADI with an actionable next step instead.
 */
export const ANLAMSIZ_ESIK = 0.1;
/** Bu skorun altında yalnız aday menüsü; üstünde (ama net eşiğin altında) en olası konunun içeriği etiketli verilir. */
export const DUSUK_GUVEN_ESIK = 0.2;

/**
 * The ontology's own trigger vocabulary, tokenised once. If a query scores below
 * the routing threshold AND hits none of these, it is almost certainly outside
 * the covered fields (e.g. employment, rent, tax) — offering three consumer or
 * SGK topics as "choices" would be misleading, so we say so instead.
 */
const TETIKLEYICI_TOKENLARI: Set<string> = (() => {
  // Generic words that appear inside multi-word triggers ("cayma bedeli",
  // "satış sonrası") but prove nothing about the domain on their own.
  const genel = new Set([
    "bedel", "sonra", "iade", "ucret", "sure", "sozlesme", "odeme", "talep",
    "urun", "hizmet", "hesap", "tutar", "madde", "kanun", "taraf", "kisi",
  ]);
  const out = new Set<string>();
  for (const d of yapraklar()) {
    for (const t of d.tetikleyiciler) {
      for (const tok of analyze(t).tokens) {
        if (tok.length >= 5 && !genel.has(tok)) out.add(tok);
      }
    }
  }
  return out;
})();

export function tetikleyiciVar(sorgu: string): boolean {
  for (const tok of analyze(sorgu).tokens) {
    if (tok.length >= 5 && TETIKLEYICI_TOKENLARI.has(tok)) return true;
  }
  return false;
}

/** Section priorities: lower wins when the budget is tight. */
export const ONCELIK = {
  ozet: 10,
  kurallar: 20,
  haklar: 30,
  yol: 40,
  eksik: 50,
  argumanlar: 60,
  kararlar: 70,
  dikkat: 80,
  derinles: 90,
} as const;

export interface Oturum {
  /** decisions already shown in this session (repeat suppression) */
  gonderilen: Set<string>;
  /** the disclaimer is appended once per session, not on every answer */
  notGonderildi: boolean;
}

export function yeniOturum(): Oturum {
  return { gonderilen: new Set(), notGonderildi: false };
}

export interface SoruSonucu {
  metin: string;
  token: number;
  dugum?: string;
  guven?: number;
  hata?: string;
  /** structured twin of `metin`, returned as MCP structuredContent */
  yapisal: HukukSorCikti;
}

function bosYapisal(
  durum: HukukSorCikti["durum"],
  korpus: string,
  opts?: { mod?: HukukSorCikti["mod"]; paket?: HukukSorCikti["paket"] },
): HukukSorCikti {
  return {
    durum,
    kurallar: [],
    eksik_olgular: [],
    atiflar: [],
    korpus,
    ...(opts?.mod ? { mod: opts.mod } : {}),
    ...(opts?.paket ? { paket: opts.paket } : {}),
  };
}

const NOT =
  "NOT Bilgi amaçlıdır, hukuki danışmanlık değildir; somut olayınız için bir avukata danışın.";

function guven(skor: number): string {
  return (Math.round(skor * 100) / 100).toFixed(2);
}

/** Header line: node, confidence, card version and published snapshot. */
function baslik(
  dugumId: string,
  skor: number,
  kartSurum: number,
  durum: string,
  yayin: string,
  mod: "vatandas" | "buro",
): string {
  const modEk = mod === "buro" ? " | MOD buro" : "";
  return `DÜĞÜM ${dugumId} (güven ${guven(skor)}) | kart v${kartSurum} ${durum} | sürüm ${yayin}${modEk}`;
}

/**
 * Deterministic rule inputs derived from STRUCTURED fields only.
 *
 * Field names must match the Zod schemas in @hukuk/rules exactly; unknown keys
 * are stripped there. Nothing is inferred from the free-text `ozet` — that is
 * the client model's job, by design.
 */
function kuralGirdileri(input: HukukSorInput, dugumId: string): Record<string, unknown> {
  const parcalar = dugumId.split("/");
  const yaprak = parcalar[2] ?? "";
  const dal = parcalar[1] ?? "";
  const bugun = input.bugun ?? bugunISO();
  const tasinmaz = yaprak === "konut" || yaprak === "on-odemeli-konut";
  return {
    // gorevli_merci / arabuluculuk
    uyusmazlik_degeri_tl: input.tutar_tl ?? undefined,
    basvuru_tarihi: bugun,
    dava_tarihi: bugun,
    // ayip_zamanasimi / cayma_suresi
    teslim_tarihi: input.olay_tarihi ?? undefined,
    sozlesme_tarihi: input.olay_tarihi ?? undefined,
    // sgk_saglik_hakki / is_kazasi_bildirim / gss_alacak_zamanasimi
    isten_cikis_tarihi: input.olay_tarihi ?? undefined,
    kaza_tarihi: input.olay_tarihi ?? undefined,
    odeme_tarihi: input.olay_tarihi ?? undefined,
    // gss_prim_zamanasimi — ayrı olgu; olay_tarihi ile sessiz eşlenmez (PLAN-TR P0-D)
    odeme_suresi_son: input.odeme_suresi_son ?? undefined,
    // sgk_saglik_hakki_kosullari / issizlik_odenegi
    son_bir_yil_prim_gun: input.prim_gun_sayisi ?? undefined,
    prim_gun_sayisi: input.prim_gun_sayisi ?? undefined,
    mal_turu: tasinmaz ? "konut_tatil_amazli_tasinmaz" : "tasinan",
    ikinci_el: yaprak === "ikinci-el-galeri",
    sozlesme_turu: dal === "mesafeli-sozlesme" ? "mesafeli_mal" : undefined,
    // yetkili_yer / harc_durumu
    davaci: input.kullanici_rolu === "satici" ? "satici" : "tuketici",
    itiraz_mi: yaprak === "itiraz-ve-istinaf",
    // ortam
    bugun,
    urun_hizmet: input.urun_hizmet ?? undefined,
    talep: input.talep ?? undefined,
    dugum: dugumId,
  };
}

/** gorevli_merci sonucunu, aşamaya bağlı kuralların girdisine çevirir. */
function asamaEsle(sonuc: unknown): "hakem_heyeti" | "tuketici_mahkemesi" | null {
  if (sonuc === "tuketici_hakem_heyeti") return "hakem_heyeti";
  if (sonuc === "tuketici_mahkemesi") return "tuketici_mahkemesi";
  return null;
}

function kurallariCalistir(
  dugumId: string,
  input: HukukSorInput,
  corpus: CorpusPort,
  kural: KuralPort,
): { satirlar: string[]; eksik: string[]; uyarilar: string[]; sonuclar: KuralSonucu[]; kayitlar: Array<{ kural: string; s: KuralSonucu }> } {
  const dugum = dugumBul(dugumId);
  const girdiler = kuralGirdileri(input, dugumId);
  const satirlar: string[] = [];
  const eksik = new Set<string>();
  const uyarilar = new Set<string>();
  const sonuclar: KuralSonucu[] = [];
  const kayitlar: Array<{ kural: string; s: KuralSonucu }> = [];
  const kuralIdleri = (dugum?.kurallar ?? []).filter((k) => kural.varMi(k));

  const calistir = (kuralId: string): KuralSonucu | null => {
    try {
      const s = kural.calistir(kuralId, girdiler, String(girdiler.bugun));
      sonuclar.push(s);
      kayitlar.push({ kural: kuralId, s });
      satirlar.push(kuralSatiri(s, kuralId));
      for (const e of s.eksik_girdiler) eksik.add(e);
      for (const u of s.uyarilar) uyarilar.add(u);
      return s;
    } catch {
      return null; // a broken rule must never break the whole answer
    }
  };

  // Stage-dependent rules need the forum, which gorevli_merci computes.
  // Run it first and feed the result forward instead of asking the user.
  let asama: "hakem_heyeti" | "tuketici_mahkemesi" | null = null;
  if (kuralIdleri.includes("gorevli_merci")) {
    const s = calistir("gorevli_merci");
    asama = s ? asamaEsle(s.sonuc) : null;
  }

  for (const kuralId of kuralIdleri) {
    if (kuralId === "gorevli_merci") continue;
    // Each rule has its own stage vocabulary; map per rule, not globally.
    if (asama) {
      if (kuralId === "yetkili_yer") girdiler.asama = asama;
      else if (kuralId === "harc_durumu") {
        girdiler.asama = asama === "hakem_heyeti" ? "hakem_heyeti" : "ilk_derece";
      }
    }
    calistir(kuralId);
  }
  return { satirlar, eksik: [...eksik], uyarilar: [...uyarilar], sonuclar, kayitlar };
}

/** "6502 sayılı kanun 11. madde" gibi doğrudan madde istekleri için derinles yönlendirmesi. */
function maddeAtfiIpucu(ozet: string): string | null {
  const a = ozet.match(/(\d{3,4})\s*sayılı[^\d]{0,40}?(?:m(?:adde)?\.?\s*)?(\d{1,3})\s*\.?\s*madde|(\d{3,4})\s*sayılı[^\d]{0,40}?m(?:adde)?\.?\s*(\d{1,3})/i);
  const kn = a?.[1] ?? a?.[3], mn = a?.[2] ?? a?.[4];
  return kn && mn ? `doğrudan madde isteği: derinles aracını id="m:${kn}/${mn}" ile çağırın` : null;
}

/** Out-of-scope answer: says what we cover instead of inventing options. */
function kapsamDisiYanit(yayin: string, paket?: HukukSorCikti["paket"]): SoruSonucu {
  const metin = [
    `KAPSAM DIŞI OLABİLİR | sürüm ${yayin}`,
    "Bu anlatım tüketici veya sosyal güvenlik hukuku konularına güvenilir biçimde eşlenemedi.",
    "KAPSAM: ayıplı mal/hizmet, mesafeli satış, abonelik, kredi/kredi kartı, garanti, haksız şart, tüketici usulü; SGK sağlık hakkı, GSS, işsizlik ödeneği, iş kazası, SGK kararına itiraz.",
    "KAPSAM DIŞI: iş hukuku (kıdem/ihbar), kira, vergi, ceza, aile.",
    "SONRAKI ADIM: tüketici işlemi veya SGK işlemi olduğunu düşünüyorsanız ürün/hizmeti ya da SGK işlemini ve talebi bir cümleyle yazın.",
  ].join("\n");
  return {
    metin: butceyeSikistir(metin, 260),
    token: tokenSay(metin),
    hata: "KAPSAM_DISI",
    yapisal: bosYapisal("kapsam_disi", yayin, { paket }),
  };
}

/** Ambiguity protocol: at most three candidates, each one line, ~150 tokens. */
function belirsizYanit(adaylar: DugumAday[], yayin: string, paket?: HukukSorCikti["paket"]): SoruSonucu {
  const satirlar = adaylar.slice(0, YONLENDIRME.maxAday).map((a, i) => {
    const aciklama = a.aciklama ? ` — ${a.aciklama.slice(0, 110)}` : "";
    return `${i + 1}) ${a.id} (${guven(a.skor)})${aciklama}`;
  });
  const govde = [
    `BELİRSİZ DÜĞÜM | sürüm ${yayin}`,
    "HANGİ KONU?",
    ...satirlar,
    "DAHA İYİ YANIT İÇİN: ürün/hizmeti ya da SGK işlemini ve talebi bir cümleyle belirtip tekrar sorun (ör. 'araçta gizli ayıp, bedel iadesi' veya 'işten çıkış sonrası sağlık hakkı').",
  ].join("\n");
  const metin = butceyeSikistir(govde, 260);
  return { metin, token: tokenSay(metin), hata: "BELIRSIZ_DUGUM", yapisal: bosYapisal("belirsiz", yayin, { paket }) };
}

/** Early exit with package carry-forward (same shape as success path). */
function hataCikis(h: HukukHatasi, yayin: string, paket?: HukukSorCikti["paket"]): SoruSonucu {
  const metin = hataMetni(h);
  return { metin, token: tokenSay(metin), hata: h.kod, yapisal: bosYapisal("hata", yayin, { paket }) };
}

/** Leaf-only routing: branch nodes have rules but no citizen card. */
function yaprakMi(id: string): boolean {
  const d = dugumBul(id);
  if (d) return d.yaprak;
  return /^s\/[a-z0-9-]+\/[a-z0-9-]+$/.test(id);
}

export function hukukSor(input: HukukSorInput, corpus: CorpusPort, kural: KuralPort, oturum: Oturum): SoruSonucu {
  const yayin = corpus.yayinSurumu();
  const mod = input.mod ?? "vatandas";
  const buro = mod === "buro";
  const oncelik = buro ? ONCELIK_BURO : ONCELIK;
  // Budget: schema default 1500 for both profiles. Büro callers may pass butce:2000
  // (PLAN-BURO §2); render shortness comes from section stubs, not a silent bump.
  const butce = input.butce ?? 1500;
  // Carry prior whitelist on every exit so clients never lose paket_onceki.
  const paketOnceki = paketCoz(input.paket_onceki);
  const paketTasi = () => paketBirlestir(paketOnceki, { aktif_surum: yayin }, yayin);

  // 1. route
  const sorgu = [input.ozet, input.urun_hizmet ?? "", input.talep ?? ""].join(" ").trim();
  const adaylar = corpus
    .dugumAra(sorgu, undefined, 12)
    .filter((a) => yaprakMi(a.id))
    .slice(0, 5);
  const enIyi = adaylar[0]?.skor ?? 0;
  if (adaylar.length === 0 || enIyi < ANLAMSIZ_ESIK) {
    return hataCikis(
      {
        kod: "DUGUM_BULUNAMADI",
        mesaj: "bu anlatım kapsamdaki tüketici veya SGK konularına eşlenemedi; konu kapsam dışı olabilir",
        sonraki_adim: maddeAtfiIpucu(input.ozet) ?? "KAPSAM: tüketici (ayıplı mal/hizmet, cayma, abonelik, kredi kartı, hakem heyeti) ve SGK/işsizlik. KAPSAM DIŞI: ceza, aile/boşanma, kira, iş hukuku, vergi; bunlarda cevap uydurmayın, kullanıcıyı avukata yönlendirin. Kapsam içiyse ürün/hizmeti ve talebi bir cümleyle yazıp tekrar deneyin, ya da 'ara' ile içtihat arayın",
      },
      yayin,
      paketTasi(),
    );
  }

  const en = adaylar[0]!;
  const ikinci = adaylar[1];
  let dusukGuven = false;
  const net = en.skor >= YONLENDIRME.esik && (!ikinci || en.skor - ikinci.skor >= YONLENDIRME.marj);
  if (!net) {
    // Düşük skor + hiç tetikleyici yok => alan dışı. Sahte seçenek sunma.
    // judge the narrative only: `talep`/`urun_hizmet` carry generic words like
    // "iade" that are not evidence of a consumer transaction
    if (!tetikleyiciVar(input.ozet)) return kapsamDisiYanit(yayin, paketTasi());
    // Düşük ama anlamlı skor: boş menü yerine en olası konunun içeriğini ver, belirsizliği açıkça etiketle.
    if (en.skor < DUSUK_GUVEN_ESIK) return belirsizYanit(adaylar, yayin, paketTasi());
    dusukGuven = true;
  }

  const dugumId = en.id;
  const kart = corpus.kartGetir(dugumId);
  if (!kart) {
    return hataCikis(
      {
        kod: "DUGUM_BULUNAMADI",
        mesaj: `düğüm var ama kart yayınlanmamış: ${dugumId}`,
        sonraki_adim: "genel 'ara' aracını kullanın veya başka bir konu belirtin",
      },
      yayin,
      paketTasi(),
    );
  }

  // 2. rules
  const kuralSonuc = kurallariCalistir(dugumId, input, corpus, kural);

  // 3. card sections
  const bolum = (etiket: string): string =>
    kart.bolumler.find((b) => b.etiket === etiket)?.metin ?? "";
  const bolumler: Bolum[] = [];

  /** Push a card section; `buroMetin` rewrites from the first line when mod=buro. */
  const ekleKart = (
    etiket: string,
    ham: string,
    oncelikNo: number,
    kisaltma: string,
    buroMetin?: (ilk: string) => string,
  ) => {
    if (!ham) return;
    bolumler.push({
      etiket,
      metin: buro && buroMetin ? buroMetin(ilkSatir(ham)) : ham,
      oncelik: oncelikNo,
      kisaltma,
    });
  };

  ekleKart("ÖZET", bolum("ÖZET"), oncelik.ozet, "ayrıntı için derinleş: " + dugumId, (i) => i);

  if (kuralSonuc.satirlar.length) {
    bolumler.push({
      etiket: "KURALLAR",
      metin: kuralSonuc.satirlar.join("\n"),
      oncelik: oncelik.kurallar,
      kisaltma: "hesaplar kısaltıldı; ayrıntı için hesapla aracını kullanın",
    });
  }

  ekleKart(
    "HAKLAR",
    bolum("HAKLAR"),
    oncelik.haklar,
    "seçimlik haklar: " + (kart.kaynaklar[0] ?? ""),
    (i) => `${i} (tam liste: derinles ${dugumId})`,
  );
  ekleKart(
    "YOL",
    bolum("YOL"),
    oncelik.yol,
    "yol haritası kısaltıldı",
    (i) => `${i} (tam yol: derinles ${dugumId})`,
  );

  const eksikler = [...new Set([...(kuralSonuc.eksik ?? []), ...extraEksik(kart)])].map(eksikEtiket);
  if (eksikler.length) {
    bolumler.push({
      etiket: "EKSİK OLGULAR",
      metin: eksikler.join(", "),
      oncelik: oncelik.eksik,
      kisaltma: eksikler.slice(0, 3).join(", "),
    });
  }

  const argumanlar = corpus.argumanlar(dugumId).slice(0, 3);
  if (argumanlar.length) {
    bolumler.push({
      etiket: "ARGÜMANLAR",
      metin: buro ? `${argumanlar.length} argüman (derinles ${dugumId})` : argumanlar.map(argumanSatiri).join("\n"),
      oncelik: oncelik.argumanlar,
      kisaltma: `${argumanlar.length} argüman kısaltıldı`,
    });
  }

  // 4. representative decisions (bindingness-aware, from the same branch)
  const dal = dugumId.split("/").slice(0, 2).join("/");
  const kararlar = corpus
    .ara({
      sorgu: `${input.ozet} ${input.urun_hizmet ?? ""}`.trim(),
      alan: dal,
      limit: 4,
      butce: 400,
      // Already routed above — avoid a second ontology scan in Corpus.ara.
      dugum_ipucu: dugumId,
    })
    .filter((k) => k.temsilci_uygun)
    .slice(0, buro ? 2 : 4);
  if (kararlar.length) {
    const satirlar = kararlar.map((k) => {
      const once = oturum.gonderilen.has(k.karar_id);
      oturum.gonderilen.add(k.karar_id);
      const ana = kararSatiri(k, once, ustEki(corpus, k));
      // Surface karar_atif / ust_inceleme when present (one line; budget-safe).
      const grafik = kararBaglantiSatirlari(corpus, k).slice(0, 1);
      return grafik.length ? `${ana}\n  ${grafik[0]}` : ana;
    });
    bolumler.push({
      etiket: "KARARLAR",
      metin: satirlar.join("\n"),
      oncelik: oncelik.kararlar,
      kisaltma: `örnek kararlar: ${kararlar.map((k) => k.karar_id).slice(0, 2).join(", ")}`,
    });
  }

  const dikkat = bolum("DİKKAT");
  // Generic input-validation chatter belongs in EKSİK OLGULAR, not DİKKAT.
  const uyarilar = [...new Set(kuralSonuc.uyarilar)]
    .filter((u) => !/^Geçersiz\/eksik girdiyle|Invalid enum|Required$/i.test(u))
    .slice(0, 3);
  // Dayanak articles amended after the event: the corpus has only today's text.
  const tarihUyarilari = olaySonrasiUyarilari(
    corpus,
    [
      ...kuralSonuc.kayitlar.flatMap((k) => k.s.dayanak),
      ...(kart.kaynaklar ?? []),
      ...kart.bolumler.flatMap((b) => [...b.metin.matchAll(/\[(m:[^\]\s,]+)\]/g)].map((m) => m[1]!)),
    ],
    input.olay_tarihi ?? null,
  );
  uyarilar.push(...tarihUyarilari);
  if (dikkat || uyarilar.length) {
    bolumler.push({
      etiket: "DİKKAT",
      metin: [dikkat, ...uyarilar.map((u) => `- ${u}`)].filter(Boolean).join("\n"),
      oncelik: oncelik.dikkat,
      kisaltma: uyarilar[0] ?? "dikkat notu kısaltıldı",
    });
  }

  // Close runner-up (but still above the ambiguity margin): name it, so the
  // model can switch with one derinles call instead of re-asking the user.
  const yakinIkinci =
    ikinci && en.skor - ikinci.skor < YONLENDIRME.yakinFark ? ikinci : undefined;
  if (yakinIkinci) {
    const ad = dugumBul(yakinIkinci.id)?.ad ?? yakinIkinci.id;
    bolumler.push({
      etiket: "DİĞER OLASILIK",
      metin: `${yakinIkinci.id} — ${ad} (güven ${guven(yakinIkinci.skor)}). Olay buna uyuyorsa derinles(id="${yakinIkinci.id}").`,
      oncelik: oncelik.eksik + 5,
      kisaltma: yakinIkinci.id,
    });
  }

  const derinlesIdleri = [
    dugumId,
    ...(kart.kaynaklar ?? []).slice(0, 2),
    ...kararlar.slice(0, 1).map((k) => k.karar_id),
  ];
  bolumler.push({
    etiket: "DERINLES",
    metin: derinlesIdleri.join(" | "),
    oncelik: oncelik.derinles,
    kisaltma: dugumId,
  });

  // 5. package
  // Routing reason: which of the node's own trigger phrases the question hit.
  // It sits in the header, so it is never dropped by the budget packer.
  const tetikler = (en.tetikler ?? []).slice(0, 3);
  const neden = tetikler.length ? `\nNEDEN tetik: ${tetikler.map((t) => `"${t}"`).join(", ")}` : "";
  const alternatifler = adaylar.slice(1, 3).map((a) => a.id).join(", ");
  const dusukSatir = dusukGuven
    ? `\nDÜŞÜK GÜVEN: konu eşleşmesi kesin değil (olası alternatifler: ${alternatifler || "-"}). Aşağıdakiler olaya uymuyorsa derinles ile alternatifi aç veya olguyu netleştirip tekrar sor.`
    : "";
  const bas = baslik(dugumId, en.skor, kart.surum, kart.durum, yayin, mod) + neden + dusukSatir;
  const rezerve = oturum.notGonderildi ? 0 : tokenSay(NOT) + 1;
  const paketMetin = paketle(bas, bolumler, butce, rezerve);

  let metin = paketMetin.metin;
  if (!oturum.notGonderildi) {
    metin += "\n" + NOT;
    oturum.notGonderildi = true;
  }
  if (tokenSay(metin) > butce) metin = butceyeSikistir(metin, butce);

  const atiflar = [
    ...new Set([
      ...derinlesIdleri,
      ...kuralSonuc.kayitlar.flatMap((k) => dayanakKimlikleri(k.s.dayanak)),
    ]),
  ];
  // hukuk_sor does not open authorities; they stay in aday until derinles.
  const paket = paketBirlestir(
    paketOnceki,
    {
      aday: atiflar,
      as_of: input.olay_tarihi ?? null,
      aktif_surum: yayin,
    },
    yayin,
  );
  const yapisal: HukukSorCikti = {
    durum: "yanit",
    dugum: dugumId,
    guven: Math.round(en.skor * 100) / 100,
    ...(yakinIkinci ? { diger_olasilik: yakinIkinci.id } : {}),
    kurallar: kuralSonuc.kayitlar.map(({ kural: kuralId, s }) => {
      const deger = sonucDegeri(s);
      return {
        kural: kuralId,
        sonuc: deger === null ? null : String(deger),
        ozet: s.kisa,
        dayanak: dayanakKimlikleri(s.dayanak),
        eksik: s.eksik_girdiler,
      };
    }),
    eksik_olgular: eksikler,
    atiflar,
    korpus: yayin,
    uyarilar: tarihUyarilari,
    mod,
    paket,
  };
  return { metin, token: tokenSay(metin), dugum: dugumId, guven: en.skor, yapisal };
}

function extraEksik(kart: { bolumler: { etiket: string; metin: string }[] }): string[] {
  const b = kart.bolumler.find((x) => x.etiket === "EKSİK OLGULAR");
  if (!b) return [];
  return b.metin
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}
