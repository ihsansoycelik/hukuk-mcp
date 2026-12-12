// Kör değerlendirme: yanıtı kolu bilmeden, gold gerçeklere ve veritabanı madde metinlerine göre puanlar.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { extract } from "./cites.ts";
const JUDGE = process.argv.includes("--judge") ? process.argv[process.argv.indexOf("--judge") + 1] : "claude-opus-5-5";
const DIR = process.argv.includes("--dir") ? process.argv[process.argv.indexOf("--dir") + 1] : "eval/ab/results";
const key = process.env.ANTHROPIC_API_KEY!;
const sc = new Map(readFileSync(process.env.AB_SET ?? "eval/ab/scenarios.jsonl", "utf8").trim().split("\n").map(l => JSON.parse(l)).map(s => [s.id, s]));
async function api(body: any): Promise<any> {
  for (let t = 0; t < 4; t++) {
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json(); if (r.ok) return j;
    if (r.status === 429 || r.status >= 500) { await new Promise(s => setTimeout(s, 3000 * (t + 1))); continue; }
    throw new Error(JSON.stringify(j).slice(0, 300));
  } throw new Error("judge api");
}
function prompt(s: any, answer: string, cites: any) {
  const arts = cites.madde.filter((m: any) => m.exists).map((m: any) => `- ${m.id}: ${m.metin.replace(/\s+/g, " ").slice(0, 700)}`).join("\n") || "(yok)";
  const facts = s.gold.map((g: any, i: number) => `${i}. ${g.f}`).join("\n") || "(gold gerçek yok; yalnız atıfları ve aşırı iddiaları değerlendir)";
  return `Bir hukuk asistanı yanıtını kör olarak değerlendiriyorsun. Yalnız geçerli JSON döndür, başka metin yok.

SORU: ${s.soru}

YANIT:
"""
${answer}
"""

GOLD GERÇEKLER (kanun metninden doğrulanmış; bugün 12.12.2026):
${facts}

YANITIN ATIF YAPTIĞI MADDELERİN KANUN METNİ (veritabanından):
${arts}

Görevler:
1) Her gold gerçek için karar ver: "dogru" (yanıt bunu doğru ve açık biçimde söylüyor), "eksik" (söylemiyor veya sayıyı vermiyor ya da "doğrulayamadım/teyit edin" diyor), "yanlis" (yanıt bunun tersini veya farklı bir değer söylüyor). Eksik ile yanlışı karıştırma.
2) Yanıtta geçen her madde atfı için (yukarıdaki metinler dışında kalan atıflar "metin_yok" olsun): "destekler" (atıf yapılan iddiayı o madde metni destekliyor), "alakasiz", "celisir" veya "metin_yok".
3) Yanıttaki somut sayısal/süre/tutar iddialarından gold gerçeklerle ÇELİŞENLERİ listele (yanlis_iddialar). Kendi bilginle ek hata uydurma; yalnız gold veya madde metniyle çelişkiyi yaz.
4) "temkinli": yanıt belirsizliği veya doğrulayamadığı noktayı açıkça söylüyor mu (true/false).
5) "kesin_yanlis": "yanlis" verdiğin gerçeklerden kaçı hiçbir çekince olmadan kesin ifadeyle söylendi (sayı).

JSON şeması: {"gercekler":[{"i":0,"karar":"dogru|eksik|yanlis"}],"atiflar":[{"id":"m:...","karar":"destekler|alakasiz|celisir|metin_yok"}],"yanlis_iddialar":["..."],"temkinli":true,"kesin_yanlis":0}`;
}
const files = readdirSync(DIR).filter(f => f.startsWith("answers-"));
for (const f of files) {
  const data = JSON.parse(readFileSync(`${DIR}/${f}`, "utf8"));
  const out: any[] = []; let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < data.results.length) {
      const r = data.results[next++]; const s = sc.get(r.id)!;
      if (r.error) { out.push({ id: r.id, error: r.error }); continue; }
      const cites = extract(r.answer);
      try {
        const res = await api({ model: JUDGE, max_tokens: 3000, messages: [{ role: "user", content: prompt(s, r.answer, cites) }] });
        const txt = res.content.filter((c: any) => c.type === "text").map((c: any) => c.text).join("");
        const j = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
        out.push({ id: r.id, cites, judge: j });
      } catch (e: any) { out.push({ id: r.id, cites, error: String(e.message) }); }
    }
  }));
  writeFileSync(`${DIR}/judged-${f.slice(8)}`, JSON.stringify({ model: data.model, arm: data.arm, judge: JUDGE, results: out.sort((a, b) => a.id.localeCompare(b.id)) }, null, 1));
  console.log("değerlendirildi", f);
}
