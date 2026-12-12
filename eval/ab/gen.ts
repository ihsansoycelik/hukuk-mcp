// Taze test seti üretici. Kullanım: node eval/ab/gen.ts --name B1 --seed 11 --n 50
// Her madde bir kez kullanılır (sets/used.json); aynı soru iki sette hiç çıkmaz.
import { DatabaseSync } from "node:sqlite";
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
const arg = (k: string, d?: string) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const NAME = arg("name")!, SEED = +arg("seed", "1")!, N = +arg("n", "50")!, MODEL = arg("model", "claude-opus-5-5")!;
const db = new DatabaseSync("data/build/hukuk.db", { readOnly: true });
const key = process.env.ANTHROPIC_API_KEY!;
mkdirSync("eval/ab/sets", { recursive: true });
const usedPath = "eval/ab/sets/used.json";
const used: string[] = existsSync(usedPath) ? JSON.parse(readFileSync(usedPath, "utf8")) : [];
let st = SEED; const rnd = () => { st |= 0; st = (st + 0x6d2b79f5) | 0; let t = Math.imul(st ^ (st >>> 15), 1 | st); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const norm = (s: string) => s.replace(/\s+/g, " ");

async function api(body: any): Promise<any> {
  for (let t = 0; t < 4; t++) {
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json(); if (r.ok) return j;
    if (r.status === 429 || r.status >= 500) { await new Promise(s => setTimeout(s, 3000 * (t + 1))); continue; }
    throw new Error(JSON.stringify(j).slice(0, 300));
  } throw new Error("api");
}
// kanun ağırlıkları: kullanıcıların gerçekte sorduğu alanlar öne çıkar
const W: [string, number, string][] = [["6502", 28, "tüketici"], ["y:", 18, "tüketici yönetmeliği"], ["5510", 14, "sgk"], ["4447", 6, "sgk"], ["6098", 12, "borçlar"], ["6100", 6, "usul"], ["2004", 6, "icra"], ["6325", 5, "arabuluculuk"], ["7201", 3, "tebligat"], ["3095", 2, "faiz"]];
const tot = W.reduce((a, w) => a + w[1], 0);
function pickLaw() { let x = rnd() * tot; for (const w of W) { if ((x -= w[1]) < 0) return w; } return W[0]; }
function pickArticle(law: string): any | null {
  const rows = (law === "y:" ? db.prepare("select id,mevzuat_id,madde_no,baslik,metin from madde where id like 'y:%' and length(metin) between 250 and 1600") : db.prepare("select id,mevzuat_id,madde_no,baslik,metin from madde where mevzuat_id=? and length(metin) between 250 and 1600 and metin not like '%Mülga%' and metin not like '%Yürürlükten kaldırılmıştır%'")).all(...(law === "y:" ? [] : [law])) as any[];
  const ok = rows.filter(r => !used.includes(r.id)); return ok.length ? pick(ok) : null;
}
const STILLER = ["kendi başından geçen bir olayı 2-3 cümleyle anlatan sıradan bir vatandaş (somut tutar/tarih ver)", "tek cümlelik kısa ve doğrudan bir soru soran vatandaş", "bir şeyi YANLIŞ bilen ve bunu soruda doğruymuş gibi öne süren vatandaş (yanlış önerme; doğru cevap maddedeki hüküm)", "arkadaşına yardım etmeye çalışan, hangi hakkı/süreyi kullanabileceğini soran vatandaş"];
async function gen(a: any) {
  const stil = process.env.GEN_STIL ? STILLER[+process.env.GEN_STIL]! : pick(STILLER);
  const p = `Aşağıdaki kanun/yönetmelik maddesine dayanan, gerçek bir vatandaşın asistana sorabileceği bir Türkçe soru ve bu soru için kontrol edilebilir "gold gerçekler" yaz. Yalnız geçerli JSON döndür.

MADDE ${a.id} (${a.baslik ?? ""}):
${norm(a.metin).slice(0, 1600)}

Soru yazarı: ${stil}.
Kurallar:
- Soruda madde numarası, kanun adı veya hukuki terim (zamanaşımı, seçimlik hak vb.) geçmesin; sade dil.
- Bugünün tarihi 12 Aralık 2026. Tarih verirsen ona göre tutarlı ver.
- Soru, maddedeki en az bir somut hükmü (süre, tutar, şart, merci, hak, yükümlülük) gerektirsin.
- 1-3 gold gerçek. Her gerçek tek bir cümle olsun ve cevabın DOĞRU hali olsun. "kanit" alanı maddenin metninden BİREBİR kopyalanmış, 15-70 karakterlik bir parça olsun (gold'u destekleyen).
- "kritik": cevabın doğruluğu için olmazsa olmaz gerçek ise true.
Şema: {"soru":"...","gold":[{"f":"...","kanit":"...","kritik":true}]}`;
  const r = await api({ model: MODEL, max_tokens: 1500, messages: [{ role: "user", content: p }] });
  const txt = r.content.filter((c: any) => c.type === "text").map((c: any) => c.text).join("");
  const j = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
  const m = norm(a.metin);
  const gold = (j.gold ?? []).filter((g: any) => g.kanit && m.includes(norm(g.kanit))).map((g: any) => ({ f: g.f, kanit: [{ madde: a.id, icerir: norm(g.kanit) }], kritik: !!g.kritik }));
  if (!j.soru || !gold.length) return null;
  return { soru: j.soru, gold, stil: STILLER.indexOf(stil), kaynak: a.id };
}
// deterministik şablonlar: tarih ve tutar hesabı (eski eğitim verisi yanıltır)
const URUN = ["buzdolabı", "laptop", "akıllı telefon", "çamaşır makinesi", "televizyon", "koltuk takımı", "bisiklet", "klima", "robot süpürge", "kulaklık"];
const fmt = (n: number) => n.toLocaleString("tr-TR");
const trD = (d: Date) => `${String(d.getUTCDate()).padStart(2, "0")}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${d.getUTCFullYear()}`;
const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
const trUzun = (d: Date) => `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
function sablon(i: number) {
  const t = i % 4, u = pick(URUN);
  const ek = (f: string, kanit: any[], kritik = true) => ({ f, kanit, kritik });
  if (t === 0) { const tutar = pick([95000, 140000, 175000, 185000, 187000, 195000, 230000, 310000]); const alt = tutar < 186000;
    return { kat: "sablon-merci", soru: `${fmt(tutar)} TL'ye aldığım ${u} ayıplı çıktı, satıcı iade etmiyor. Tüketici hakem heyetine mi başvurmalıyım, mahkemeye mi?`,
      gold: [ek("2026 için hakem heyeti parasal sınırı 186.000 TL'dir", [{ hesap: "gorevli_merci 2026 sınır 186000" }]), ek(alt ? `${fmt(tutar)} TL sınırın altındadır: tüketici hakem heyetine başvuru zorunludur` : `${fmt(tutar)} TL sınırın üzerindedir: tüketici mahkemesi görevlidir, hakem heyetine başvurulamaz`, [{ hesap: "tutar karşılaştırması" }])] }; }
  if (t === 1) { const teslim = new Date(Date.UTC(2023 + Math.floor(rnd() * 4), Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 27))); const son = new Date(teslim); son.setUTCFullYear(son.getUTCFullYear() + 2); const gecti = son.getTime() < Date.UTC(2026, 11, 12);
    return { kat: "sablon-zamanasimi", soru: `${trUzun(teslim)} tarihinde ${u} teslim aldım, şimdi arıza çıktı. Ayıplı mal hakkımı hangi tarihe kadar kullanabilirim? Süre dolmuş mu?`,
      gold: [ek(`İki yıllık zamanaşımı teslimden itibaren işler; süre ${trD(son)} tarihinde dolar`, [{ hesap: "teslim+2yıl" }]), ek(gecti ? "Bugün itibarıyla süre dolmuştur (ayıp ağır kusur/hile ile gizlenmişse zamanaşımı uygulanmaz)" : "Bugün itibarıyla süre dolmamıştır", [{ hesap: "bugün karşılaştırması" }])] }; }
  if (t === 2) { const prim = pick([420, 540, 640, 780, 850, 940, 1010, 1100, 1250]); const gun = prim >= 1080 ? 300 : prim >= 900 ? 240 : prim >= 600 ? 180 : 0;
    return { kat: "sablon-issizlik", soru: `İşten çıkarıldım. Son üç yılda toplam ${prim} gün işsizlik sigortası primi ödedim, son 120 günüm de kesintisiz çalışmaydı. İşsizlik ödeneği alabilir miyim, kaç gün?`,
      gold: [ek(gun ? `${gun} gün işsizlik ödeneği verilir` : "En az 600 gün prim şartı sağlanmadığından işsizlik ödeneği hakkı doğmaz", [{ madde: "m:4447/50", icerir: "600 gün" }])] }; }
  const gun = pick([3, 8, 12, 14, 15, 19, 26]); const ice = gun <= 14;
  return { kat: "sablon-cayma", soru: `İnternetten ${u} sipariş ettim, ${gun} gün önce elime ulaştı. Kullanmadım ama vazgeçtim. Cayma hakkım hâlâ var mı?`,
    gold: [ek(ice ? `Teslimden itibaren on dört gün içinde olduğu için cayma hakkı vardır` : `Cayma süresi on dört gündür; ${gun}. gün bu süreyi aştığından cayma hakkı sona ermiştir (ayıp yoksa)`, [{ madde: "m:6502/48", icerir: "on dört gün" }])] };
}
const out: any[] = []; const newUsed: string[] = []; let k = 0;
const nSablon = Math.round(N * 0.2), nMadde = N - nSablon;
const jobs: (() => Promise<void>)[] = [];
for (let i = 0; i < nSablon; i++) { const s = sablon(i); jobs.push(async () => { out.push({ id: `${NAME}-s${i}`, kat: s.kat, soru: s.soru, gold: s.gold, kapsam_disi: false }); }); }
for (let i = 0; i < nMadde; i++) { const w = pickLaw(); const a = pickArticle(w[0]); if (!a) continue; used.push(a.id); newUsed.push(a.id);
  jobs.push(async () => { try { const g = await gen(a); if (g) out.push({ id: `${NAME}-${String(++k).padStart(2, "0")}`, kat: `${w[2]}`, soru: g.soru, gold: g.gold, kapsam_disi: false, kaynak: g.kaynak, stil: g.stil }); } catch (e: any) { console.log("üretim hatası", a.id, e.message.slice(0, 80)); } }); }
let nx = 0; await Promise.all(Array.from({ length: 4 }, async () => { while (nx < jobs.length) await jobs[nx++](); }));
writeFileSync(`eval/ab/sets/${NAME}.jsonl`, out.map(o => JSON.stringify(o)).join("\n") + "\n");
writeFileSync(usedPath, JSON.stringify(used));
console.log(`${NAME}: ${out.length} senaryo (${nSablon} şablon), ${out.reduce((a, o) => a + o.gold.length, 0)} gold`);
