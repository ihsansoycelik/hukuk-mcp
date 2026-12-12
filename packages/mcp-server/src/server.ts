/**
 * MCP tool surface — five tools, deliberately.
 *
 * Tool definitions are paid for on every model turn, so the surface is small and
 * the descriptions are one sentence each. Capability lives in the parameter
 * schemas and in the orchestration behind hukuk_sor, not in tool count.
 */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { toJsonSchemaCompat } from "@modelcontextprotocol/sdk/server/zod-json-schema-compat.js";
import { z } from "zod";
import {
  AraInput,
  DerinlesInput,
  DogrulaCikti,
  DogrulaInput,
  HesaplaCikti,
  HesaplaInput,
  HukukSorCikti,
  HukukSorInput,
  idTuru,
  paketCoz,
} from "@hukuk/schema";
import { dugumBul, tumDugumler, surum as ontolojiSurum } from "@hukuk/ontology";
import { paketle, tokenSay, butceyeSikistir } from "./budget.ts";
import { atifOzeti, atifRaporu, bozulmaUyarisi, type Atif } from "./atif.ts";
import { dogrulaId, dogrulaKunye, kunyeToId } from "./dogrulaKimlik.ts";
import { ORNEK_GIRDI } from "@hukuk/rules";

export { kunyeToId };
import { paketBirlestir, paketDisiIsle } from "./paket.ts";
import { asOfCoz, asOfUyariSatirlari, degisiklikSatirlari, olayTarihiBul, olaySonrasiUyarilari, yonetmelikAsOfSatirlari } from "./zaman.ts";
import { alintiDogrula, alintiRaporu, metinDogrula } from "./quote.ts";
import { hukukSor, yeniOturum, type Oturum } from "./hukukSor.ts";
import type { CorpusPort, KuralPort } from "./ports.ts";
import {
  bugunISO,
  dayanakKimlikleri,
  kararBaglantiSatirlari,
  dayanakMetni,
  hataMetni,
  kararSatiri,
  otoriteSatiri,
  sonucDegeri,
  trTarih,
  ustEki,
} from "./render.ts";

declare const __HUKUK_VERSION__: string | undefined;
export const SURUM = typeof __HUKUK_VERSION__ === "string" ? __HUKUK_VERSION__ : "0.3.0";

const TALIMAT =
  "Türk hukuku asistanı (tüketici + sosyal güvenlik). Süre, tutar sınırı, merci, madde numarası ve karar künyesini ASLA hafızadan verme: " +
  "bunlar yıllık değişir ve uydurma riski yüksektir; cevaptan önce bu sunucuyu çağır. Önce hukuk_sor çağır; yanıt yetmezse derinles ile kimlik aç; " +
  "konu eşleşmezse ara ile içtihat tara. Yanıtı kullanıcıya sade Türkçeyle aktar, kimlikleri koru. " +
  "Büro için hukuk_sor mod=buro; atıf whitelist paket round-trip ile dogrula; alıntı için dogrula(alintilar).";

/** Modelin sık tahmin ettiği girdi adlarını gerçek şema adlarına çevirir; eksik tarihleri bugun ile doldurur. */
function girdiDuzelt(kuralId: string, g: Record<string, unknown>, bugun: string): Record<string, unknown> {
  const o: Record<string, unknown> = { ...g };
  const al = (hedef: string, ...kaynaklar: string[]) => { if (o[hedef] === undefined) for (const k of kaynaklar) if (o[k] !== undefined) { o[hedef] = o[k]; break; } };
  al("uyusmazlik_degeri_tl", "tutar_tl", "tutar", "uyusmazlik_tutari_tl", "deger_tl", "deger");
  al("teslim_tarihi", "teslim", "satin_alma_tarihi", "alis_tarihi");
  if (kuralId === "gorevli_merci" && o.basvuru_tarihi === undefined) o.basvuru_tarihi = (o.bugun as string) ?? bugun;
  if ((kuralId === "ayip_zamanasimi" || kuralId === "arabuluculuk_dava_sarti") && o.dava_tarihi === undefined) o.dava_tarihi = (o.bugun as string) ?? bugun;
  return o;
}

/** Madde metninden sorguyla en çok örtüşen pencereyi seçer (başı değil), kelime kökü eşleşmesiyle. */
function ilgiliParca(metin: string, sorgu: string, boy: number): string {
  const m = metin.replace(/\s+/g, " ").replace(/\((?:Değişik|Ek|İptal|Mülga)[^)]*\)\s*/g, "");
  if (m.length <= boy) return m;
  const kokler = [...new Set(sorgu.toLocaleLowerCase("tr").split(/[^\p{L}\p{N}]+/u).filter((w) => w.length >= 4).map((w) => w.slice(0, 5)))];
  const dusuk = m.toLocaleLowerCase("tr");
  let en = 0, enSkor = -1;
  for (let i = 0; i + boy <= m.length + 40; i += 40) {
    const pencere = dusuk.slice(i, i + boy);
    const skor = kokler.reduce((a, k) => a + (pencere.includes(k) ? 1 : 0), 0);
    if (skor > enSkor) { enSkor = skor; en = i; }
  }
  return (en > 0 ? "…" : "") + m.slice(en, en + boy) + (en + boy < m.length ? "…" : "");
}

/** Model kural adını tahmin ederse en yakın gerçek kurala yönlendir. */
function kuralOner(ad: string): string | null {
  const a = ad.toLowerCase();
  const harita: [RegExp, string][] = [[/hakem|merci|parasal|sinir|sınır|mahkeme/, "gorevli_merci"], [/zamana|ayip|ayıp/, "ayip_zamanasimi"], [/cayma/, "cayma_suresi"], [/arabulu/, "arabuluculuk_dava_sarti"],
    [/issizlik|işsizlik/, "issizlik_odenegi"], [/saglik|sağlık/, "sgk_saglik_hakki"], [/faiz/, "yasal_faiz"], [/sure|süre|son_gun/, "sure_son_gun"], [/kaza/, "is_kazasi_bildirim"]];
  return harita.find(([re]) => re.test(a))?.[1] ?? null;
}

/** Serbest yazılmış madde atfını kanonik kimliğe çevirir: "6502/11", "6502 sayılı kanun m. 11", "M:6502/11 ". */
function kimlikDuzelt(id: string): string {
  let s = id.trim();
  if (/^[MYKTSA][:/]/.test(s) && !/^[a-z]/.test(s)) s = s[0]!.toLowerCase() + s.slice(1);
  const a = s.match(/^(\d{3,4})\s*[\/.]\s*(\d{1,3}[A-Za-z]?)$/) ?? s.match(/^(\d{3,4})\s*sayılı[^\d]{0,40}?(?:m(?:adde)?\.?\s*)?(\d{1,3})(?:\.\s*madde)?\s*$/i);
  if (a) s = `m:${a[1]}/${a[2]}`;
  return s;
}

function metin(t: string) {
  return { content: [{ type: "text" as const, text: t }] };
}

function paketSatiri(p: { okunan: string[]; aday: string[]; aktif_surum: string }): string {
  return `PAKET okunan=${p.okunan.join("|") || "-"} | aday=${p.aday.join("|") || "-"} | sürüm ${p.aktif_surum}`;
}

/**
 * Every tool only reads the compiled corpus and runs deterministic rules: no
 * writes, no network, same input gives the same output.
 */
const SALT_OKUNUR = {
  readOnlyHint: true,
  idempotentHint: true,
  destructiveHint: false,
  openWorldHint: false,
} as const;

/** Text stays the primary channel; structuredContent is its machine-readable twin. */
function yapili<T extends Record<string, unknown>>(t: string, yapisal: T) {
  return { content: [{ type: "text" as const, text: t }], structuredContent: yapisal };
}

/** Error text: no structured twin, so flag it as an error. */
function hata(t: string) {
  return { content: [{ type: "text" as const, text: t }], isError: true as const };
}

export function olusturSunucu(corpus: CorpusPort, kural: KuralPort): McpServer {
  const sunucu = new McpServer({ name: "turk-hukuk", version: SURUM }, { instructions: TALIMAT });

  /** One session per server process; stdio transport is one client. */
  const oturum: Oturum = yeniOturum();

  sunucu.registerTool(
    "hukuk_sor",
    {
      title: "Hukuki soru (tek çağrı)",
      description:
        "Tüketici (ayıplı mal, cayma, hakem heyeti) ve SGK/işsizlik soruları: haklar, süreler, güncel sınırlar, merci, kimlikli atıf. Cevaptan önce çağır.",
      inputSchema: HukukSorInput.shape,
      annotations: SALT_OKUNUR,
    },
    async (args) => {
      const input = HukukSorInput.parse(args);
      input.ozet = input.ozet.slice(0, 1200);
      const sonuc = hukukSor(input, corpus, kural, oturum);
      return yapili(sonuc.metin, sonuc.yapisal);
    },
  );

  sunucu.registerTool(
    "derinles",
    {
      title: "Kimlik aç",
      description: "m:, y:, k:, t/ kimliğinin tam metnini açar. Kanun metnini hafızadan alıntılama.",
      inputSchema: DerinlesInput.shape,
      annotations: SALT_OKUNUR,
    },
    async (args) => {
      const input = DerinlesInput.parse(args);
      const butce = input.butce ?? 900;
      const yayin = corpus.yayinSurumu();
      // as_of alanı veya "m:6502/12@2026-01-01" eki (alan ezer)
      const girdiId = (/^(ygt|bam|ilk)-/.test(kimlikDuzelt(input.id)) ? `k:${kimlikDuzelt(input.id)}` : kimlikDuzelt(input.id))
        .replace(/^(m:\d+)\/(gecici|ek)[\s/_-]*(?:madde[\s_-]*)?(\d+)/i, (_, a, b, c) => `${a}/${String(b).toLowerCase()}-${c}`);
      const { kimlik, asof } = asOfCoz(girdiId, input.as_of);
      const tur = idTuru(kimlik);
      const withPaket = (govde: string, okunanId: string) => {
        const paket = paketBirlestir(paketCoz(input.paket_onceki), { okunan: [okunanId], as_of: asof ?? null, aktif_surum: yayin }, yayin);
        return yapili(butceyeSikistir(`${govde}\n${paketSatiri(paket)}`, butce), { paket });
      };

      if (tur === "madde" || tur === "yonetmelik") {
        const m = corpus.maddeGetir(kimlik, asof ?? undefined);
        if (!m) return metin(hataMetni({ kod: "KIMLIK_COZULEMEDI", mesaj: `${tur === "yonetmelik" ? "yönetmelik maddesi" : "madde"} bulunamadı: ${input.id}`, sonraki_adim: "bu numarada madde yok; konu veya ifadeyle ara aracını deneyin, ya da dogrula ile kimliği kontrol edin. Biçim örneği: m:6502/11, geçici madde m:5510/gecici-31, yönetmelik y:<yonetmelik>/<no>" }));
        const degisiklikler = corpus.degisiklikler?.(m.id) ?? [];
        const degismis = degisiklikler.length > 0 || Boolean(m.degisiklik);
        // AGENTS.md §1.5: as_of verilmedi ise sessizce güncel metin verilmez; açıkça etiketlenir.
        const guncelNotu = !asof && degismis
          ? `GÜNCEL METİN (as_of verilmedi; ${m.id} değişiklik görmüş, olay tarihi eskiyse as_of ile sürüm iste)`
          : "";
        const dg = degisiklikSatirlari(degisiklikler);
        const asofSatir = tur === "yonetmelik" ? yonetmelikAsOfSatirlari(m.metin, asof) : asOfUyariSatirlari(corpus, m.id, asof);
        const dayanan = corpus.maddeyeDayananKararlar?.(m.id, 3) ?? [];
        const dayananSatiri = dayanan.length
          ? `DAYANAN KARARLAR ${corpus.maddeyeDayananSayisi?.(m.id) ?? dayanan.length} karar | ${dayanan.join(" | ")}`
          : "";
        const govde = [
          `MADDE ${m.id}${asof ? `@${asof}` : ""} | ${m.baslik ?? ""}`.trim(),
          guncelNotu,
          ...asofSatir,
          ...dg,
          dayananSatiri,
          m.metin,
          dg.length === 0 && m.degisiklik ? `DEĞİŞİKLİK ${m.degisiklik}` : "",
          `KAYNAK ${m.kaynak_url}`,
        ]
          .filter(Boolean)
          .join("\n");
        return withPaket(govde, m.id);
      }

      if (tur === "karar") {
        const k = corpus.kararGetir(kimlik);
        if (!k) return metin(hataMetni({ kod: "KIMLIK_COZULEMEDI", mesaj: `karar bulunamadı: ${input.id}`, sonraki_adim: "karar kimliği bulunamadı; künye veya konuyla ara aracını deneyin (örnek: ara sorgu=\"ayıplı mal Yargıtay 13. HD\"); kimliği uydurmayın" }));
        const seviye = input.seviye ?? "L1";
        // The published corpus carries L0/L1 only; L2 (paragraphs) and L3 (full
        // text) are future layers. Say so instead of silently pretending L1 == L3.
        const seviyeNotu =
          seviye === "L2" || seviye === "L3"
            ? `NOT Bu sürümde ${seviye} katmanı yayınlanmadı (yalnızca L0/L1); aşağıdaki L1 özetidir.`
            : "";
        const bozUyari = bozulmaUyarisi(corpus, k.karar_id, k.mahkeme);
        const govde = [
          `KARAR ${k.karar_id} | ${k.daire || k.mahkeme} | ${trTarih(k.tarih)} | ${k.kesinlesme}`,
          otoriteSatiri(k),
          bozUyari ?? "",
          seviye === "L0" ? (k.l0 ?? "") : (k.l1 || k.l0 || ""),
          seviyeNotu,
          ...kararBaglantiSatirlari(corpus, k),
          `KAYNAK ${k.kaynak_url}`,
        ]
          .filter(Boolean)
          .join("\n");
        return withPaket(govde, k.karar_id);
      }

      if (tur === "dugum") {
        const kart = corpus.kartGetir(kimlik);
        const d = dugumBul(kimlik);
        if (!kart) return metin(hataMetni({ kod: "KIMLIK_COZULEMEDI", mesaj: `kart yok: ${input.id}`, sonraki_adim: "hukuk_sor ile konuyu tarif edin" }));
        const paketMetin = paketle(
          `DÜĞÜM ${kimlik} (${d?.ad ?? ""}) | kart v${kart.surum} ${kart.durum}`,
          kart.bolumler.map((b) => ({ etiket: b.etiket, metin: b.metin, oncelik: b.oncelik })),
          Math.max(200, butce - 40),
        );
        return withPaket(paketMetin.metin, kimlik);
      }

      if (tur === "arguman") {
        const a = corpus.argumanGetir?.(input.id) ?? null;
        if (!a) return metin(hataMetni({ kod: "KIMLIK_COZULEMEDI", mesaj: `argüman bulunamadı: ${input.id}`, sonraki_adim: "hukuk_sor yanıtındaki argüman kimliğini kullanın" }));
        const govde = [
          `ARGÜMAN ${a.id} (${a.taraf})`,
          a.iddia,
          `KABUL ${a.kabul} / RET ${a.ret}`,
          a.belirleyici ? `BELİRLEYİCİ ${a.belirleyici}` : "",
        ]
          .filter(Boolean)
          .join("\n");
        return withPaket(govde, a.id);
      }

      return metin(hataMetni({ kod: "KIMLIK_COZULEMEDI", mesaj: `tanınmayan kimlik: ${input.id}`, sonraki_adim: "kimlik biçimi: m:6502/11 (madde), m:5510/gecici-31 (geçici madde), y:<yonetmelik>/<no>, k:<karar-id>, t/<düğüm>. Kanun numarası ve madde numarasını biliyorsanız 6502/11 yazmanız da yeter" }));
    },
  );

  sunucu.registerTool(
    "ara",
    {
      title: "Karar ara",
      description: "Yargıtay/BAM kararı ve madde ara; karar künyesini uydurma, buradan al.",
      inputSchema: AraInput.shape,
      annotations: SALT_OKUNUR,
    },
    async (args) => {
      const input = AraInput.parse(args);
      const butce = input.butce ?? 800;
      const limit = input.limit ?? 5;
      // guard rails live in code so the schema can stay small (schema is paid
      // for on every model turn; a handler check is free)
      const sorgu = input.sorgu.slice(0, 200);
      const arama = corpus.araDetay
        ? corpus.araDetay({ ...input, sorgu, limit })
        : { hits: corpus.ara({ ...input, sorgu, limit }), strateji: "", denenen: [] as string[] };
      const hits = arama.hits;
      const maddeler = corpus.maddeAra?.(sorgu, 3) ?? [];
      const yayin = corpus.yayinSurumu();
      if (hits.length === 0 && maddeler.length === 0) {
        const satirlar = [hataMetni({ kod: "DUGUM_BULUNAMADI", mesaj: `sonuç yok: ${input.sorgu}`, sonraki_adim: "daha kısa ve genel bir sorgu deneyin" })];
        if (arama.denenen.length) {
          const uzun = sorgu.trim().split(/\s+/).length > 3;
          const oneri = uzun
            ? "sorguyu 2-3 anahtar sözcüğe kısaltın, ya da olayı hukuk_sor ile anlatın"
            : "gündelik sözcük yerine hukuki terim deneyin (ör. 'bedel iadesi', 'ayıp'), ya da olayı hukuk_sor ile anlatın";
          satirlar.push("STRATEJİ yok", `DENENEN ${arama.denenen.join(", ")} | SONRAKİ ADIM ${oneri}`);
        }
        const paketBos = paketBirlestir(paketCoz(input.paket_onceki), { aktif_surum: yayin }, yayin);
        return yapili(satirlar.join("\n"), { paket: paketBos });
      }
      const bolumler = [
        {
          etiket: "KARARLAR",
          metin: hits.map((k) => kararSatiri(k, false, ustEki(corpus, k))).join("\n"),
          oncelik: 10,
        },
      ];
      if (maddeler.length) {
        bolumler.push({
          etiket: "MEVZUAT",
          metin: maddeler
            .map((m) => `- ${m.id} ${m.baslik ?? ""} — ${ilgiliParca(corpus.maddeGetir(m.id)?.metin ?? m.metin, sorgu, 260)}`)
            .join("\n"),
          oncelik: 20,
        });
      }
      // the strategy line sits in the header so the budget packer never drops it
      const stratejiSatiri = arama.strateji ? `\nSTRATEJİ ${arama.strateji}` : "";
      const aday = [...hits.map((k) => k.karar_id), ...maddeler.map((m) => m.id)];
      const arastirma = paketBirlestir(paketCoz(input.paket_onceki), { aday, aktif_surum: yayin }, yayin);
      const paket = paketle(
        `ARA ${hits.length} karar, ${maddeler.length} madde | sürüm ${yayin}${stratejiSatiri}`,
        bolumler,
        Math.max(200, butce - 40),
      );
      return yapili(butceyeSikistir(`${paket.metin}\n${paketSatiri(arastirma)}`, butce), { paket: arastirma });
    },
  );

  sunucu.registerTool(
    "hesapla",
    {
      title: "Süre ve merci hesapla",
      description: "Deterministik süre, eşik, merci ve faiz hesabı; kural ve girdi adları kural alanında.",
      inputSchema: HesaplaInput.shape,
      annotations: SALT_OKUNUR,
    },
    async (args) => {
      const input = HesaplaInput.parse(args);
      const h = input as { kural: string; girdiler: Record<string, unknown> };
      h.kural = h.kural.trim().toLowerCase().replace(/ı/g, "i").replace(/ş/g, "s").replace(/ğ/g, "g").replace(/ü/g, "u").replace(/ö/g, "o").replace(/ç/g, "c").replace(/[\s-]+/g, "_");
      const gt = String(h.girdiler.teslim_tarihi ?? ""), dt = String(h.girdiler.dava_tarihi ?? "");
      if (/^\d{4}-\d{2}-\d{2}$/.test(gt) && /^\d{4}-\d{2}-\d{2}$/.test(dt) && dt < gt) {
        return hata(hataMetni({ kod: "PARAMETRE_GUNCEL_DEGIL", mesaj: `dava_tarihi (${dt}) teslim_tarihi (${gt}) tarihinden önce olamaz`, sonraki_adim: "tarihleri kontrol edip YYYY-MM-DD biçiminde yeniden deneyin; teslim tarihi önce, dava/başvuru tarihi sonra gelmelidir" }));
      }
      if (!kural.varMi(h.kural)) {
        const gecerli = kural.listele?.().join(", ") ||
          "arabuluculuk_dava_sarti, ayip_zamanasimi, cayma_suresi, gorevli_merci, gss_alacak_zamanasimi, gss_gelir_testi, gss_prim_zamanasimi, harc_durumu, is_kazasi_bildirim, issizlik_odenegi, sgk_dava_yolu, sgk_saglik_hakki, sgk_saglik_hakki_kosullari, sure_son_gun, yasal_faiz, yetkili_yer";
        const ipucu = kuralOner(h.kural);
        return hata(hataMetni({ kod: "PARAMETRE_GUNCEL_DEGIL", mesaj: `bilinmeyen kural: ${h.kural}`, sonraki_adim: `${ipucu ? `büyük olasılıkla ${ipucu} (girdi örneği ${JSON.stringify(ORNEK_GIRDI[ipucu] ?? {})}); ` : ""}geçerli kurallar: ${gecerli}` }));
      }
      const gun = (h.girdiler.bugun as string) ?? bugunISO();
      const s = kural.calistir(h.kural, { ...girdiDuzelt(h.kural, h.girdiler, gun), bugun: gun }, gun);
      const deger =
        typeof s.sonuc === "object" && s.sonuc !== null && "tarih" in s.sonuc
          ? trTarih(String((s.sonuc as { tarih: string }).tarih))
          : String(s.sonuc);
      const dayanakIdleri = dayanakKimlikleri(s.dayanak);
      const tarihUyarilari = olaySonrasiUyarilari(corpus, s.dayanak, olayTarihiBul(h.girdiler));
      const govde = [
        `KURAL ${h.kural} | SONUÇ ${deger} | ${s.onay_durumu}`,
        s.kisa,
        s.dayanak.length ? `DAYANAK${dayanakMetni(s.dayanak)}` : "",
        s.eksik_girdiler.length ? `EKSİK ${s.eksik_girdiler.join(", ")}` : "",
        s.varsayimlar.length ? `VARSAYIM ${s.varsayimlar.join(" | ")}` : "",
        s.uyarilar.length ? `UYARI ${s.uyarilar.join(" | ")}` : "",
        ...tarihUyarilari,
        `PARAMETRE ${s.parametre_surumu}`,
      ]
        .filter(Boolean)
        .join("\n");
      return yapili(butceyeSikistir(govde, 600), {
        kural: h.kural,
        sonuc: sonucDegeri(s),
        ozet: s.kisa,
        dayanak: dayanakIdleri,
        varsayimlar: s.varsayimlar,
        eksik: s.eksik_girdiler,
        uyarilar: tarihUyarilari,
        parametre_surumu: s.parametre_surumu,
      });
    },
  );

  sunucu.registerTool(
    "dogrula",
    {
      title: "Atıf denetimi",
      description: "Atıf/alıntı denetimi (id, künye, metin, alintilar).",
      inputSchema: DogrulaInput.shape,
      annotations: SALT_OKUNUR,
    },
    async (args) => {
      const input = DogrulaInput.parse(args);
      const paket = paketCoz(input.paket);
      const whitelist = Boolean(paket);
      /** Single-citation path: same PAKET_DISI whitelist as metin mode. */
      const tek = (a: Atif) => {
        const [atif] = paketDisiIsle([a], paket?.okunan);
        return yapili(butceyeSikistir(atifRaporu([atif!], { whitelistVar: whitelist }), 1200), {
          atiflar: [atif!],
          ozet: atifOzeti([atif!]),
        });
      };
      if (input.alintilar?.length) {
        const atiflar = paketDisiIsle(alintiDogrula(corpus, input.alintilar), paket?.okunan);
        return yapili(butceyeSikistir(alintiRaporu(atiflar, whitelist), 1200), {
          atiflar,
          ozet: atifOzeti(atiflar),
        });
      }
      if (input.metin) {
        const atiflar = metinDogrula(corpus, input.metin, paket?.okunan);
        return yapili(butceyeSikistir(atifRaporu(atiflar, { whitelistVar: whitelist }), 1200), {
          atiflar,
          ozet: atifOzeti(atiflar),
        });
      }
      if (input.id) return tek(dogrulaId(corpus, input.id));
      if (input.kunye) return tek(dogrulaKunye(corpus, input.kunye, kunyeToId(input.kunye)));
      return hata(hataMetni({ kod: "KIMLIK_COZULEMEDI", mesaj: "kunye veya id gerekli", sonraki_adim: "id ya da künye metni verin" }));
    },
  );

  // ------------------------- prompts & resources -------------------------
  // Prompts encode the good workflow so a client model does not have to discover
  // it; the resource exposes the ontology tree lazily (never auto-loaded).

  sunucu.registerPrompt(
    "tuketici_sikayeti_analizi",
    {
      description: "Olayı toplar, hukuk_sor ile analiz eder, eksik olguları sorar ve yol haritası çıkarır.",
      argsSchema: { sikayet: z.string().describe("Kullanıcının kendi cümleleriyle anlattığı olay") },
    },
    ({ sikayet }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text:
              `Aşağıdaki tüketici şikâyetini analiz et.\n\nŞİKÂYET: ${sikayet}\n\n` +
              "Adımlar: 1) eksik olguları (tarih, tutar, ürün, talep) belirle. 2) hukuk_sor aracını bu olgularla çağır. " +
              "3) yanıttaki EKSİK OLGULAR alanındaki bilgileri kullanıcıya tek tek sor. " +
              "4) yanıtı sade Türkçeyle, YOL bölümündeki sırayı koruyarak özetle. " +
              "5) kimlikleri (m:, k:, t/) aynen koru ve kullanıcıya hukuki danışmanlık olmadığını hatırlat.",
          },
        },
      ],
    }),
  );

  sunucu.registerPrompt(
    "basvuru_taslagi",
    {
      description: "Bir düğümün yol haritasından ihtarname veya başvuru iskeleti üretir.",
      argsSchema: {
        dugum_id: z.string().describe("t/ veya s/ ile başlayan düğüm kimliği"),
        taraf: z.string().optional().describe("Muhatap: satıcı, banka, hakem heyeti vb."),
      },
    },
    ({ dugum_id, taraf }) => ({
      messages: [
        {
          role: "user",
          content: {
            type: "text",
            text:
              `derinles aracını id="${dugum_id}" ile çağır ve dönen kartın YOL ve HAKLAR bölümlerini kullan. ` +
              `Muhatap: ${taraf ?? "belirtilmedi"}. ` +
              "Kısa bir başvuru/dilekçe iskeleti yaz: başlık, muhatap, konu, olgular, hukuki dayanak (karttaki m: kimlikleri), talep, ekler. " +
              "Uydurma künye veya madde numarası yazma; yalnızca kartta geçen kimlikleri kullan. " +
              "Sonuna 'TASLAK — avukat kontrolü önerilir' notu ekle.",
          },
        },
      ],
    }),
  );

  /**
   * L0 ontology view over one id space. `t/` (consumer) and `s/` (SGK) share the
   * same node shape, so the same renderer serves both resources.
   */
  const ontolojiKaynagi = (
    ad: string,
    uri: string,
    baslik: string,
    onek: string,
    aciklama: string,
  ): void => {
    sunucu.registerResource(ad, uri, { description: aciklama, mimeType: "text/plain" }, async () => {
      const satirlar = tumDugumler()
        .filter((d) => d.derinlik > 0 && d.id.startsWith(onek))
        .map((d) => `${"  ".repeat(d.derinlik - 1)}${d.id} — ${d.ad}${d.kurallar.length ? ` [${d.kurallar.join(",")}]` : ""}`);
      return {
        contents: [
          {
            uri,
            mimeType: "text/plain",
            text: `${baslik} v${ontolojiSurum()}\n${satirlar.join("\n")}`,
          },
        ],
      };
    });
  };

  // Output schemas are not advertised in tools/list (they cost tokens on every
  // turn); structuredContent is still returned and its JSON Schemas live here.
  sunucu.registerResource(
    "cikti-semalari",
    "sema://cikti",
    { title: "Çıktı şemaları", description: "hukuk_sor, hesapla ve dogrula structuredContent JSON Schema'ları.", mimeType: "application/json" },
    async () => ({
      contents: [
        {
          uri: "sema://cikti",
          mimeType: "application/json",
          text: JSON.stringify({
            hukuk_sor: toJsonSchemaCompat(HukukSorCikti),
            hesapla: toJsonSchemaCompat(HesaplaCikti),
            dogrula: toJsonSchemaCompat(DogrulaCikti),
          }),
        },
      ],
    }),
  );

  ontolojiKaynagi(
    "ontoloji-tuketici",
    "ontoloji://tuketici",
    "TÜKETİCİ ONTOLOJİSİ",
    "t/",
    "Ağacın L0 görünümü: dal ve yaprak düğüm kimlikleri, adları ve kural setleri.",
  );
  ontolojiKaynagi(
    "ontoloji-sgk",
    "ontoloji://sgk",
    "SGK ONTOLOJİSİ",
    "s/",
    "Sosyal güvenlik ağacının L0 görünümü: dal ve yaprak düğüm kimlikleri, adları ve kural setleri.",
  );

  return sunucu;
}

export { yeniOturum };
