// Yanıt metninden madde ve karar atıflarını çıkarır, veritabanında var mı diye bakar.
import { DatabaseSync } from "node:sqlite";
const db = new DatabaseSync("data/build/hukuk.db", { readOnly: true });
const ABBR: Record<string, string> = { TKHK: "6502", TBK: "6098", HMK: "6100", TTK: "6102", TMK: "4721", "İİK": "2004", ABK: "6325", "SGK": "5510" };
const NAMES: [RegExp, string][] = [[/tüketicinin korunması hakkında kanun/i, "6502"], [/türk borçlar kanunu|borçlar kanunu/i, "6098"],
  [/hukuk muhakemeleri kanunu/i, "6100"], [/icra ve iflas kanunu/i, "2004"], [/işsizlik sigortası kanunu/i, "4447"],
  [/sosyal sigortalar ve genel sağlık sigortası kanunu/i, "5510"], [/arabuluculuk kanunu/i, "6325"]];
export type Madde = { raw: string; id: string; inCorpus: boolean; exists: boolean; metin?: string };
export type Karar = { raw: string; esas: string; kararNo: string; found: boolean };
const lawInCorpus = (n: string) => !!db.prepare("select 1 from mevzuat where id=?").get(n);
export function extract(text: string): { madde: Madde[]; karar: Karar[] } {
  const seen = new Map<string, Madde>();
  const add = (law: string, no: string, raw: string) => {
    const id = `m:${law}/${no}`; if (seen.has(id)) return;
    const inC = lawInCorpus(law); const r = inC ? db.prepare("select metin from madde where id=?").get(id) as any : null;
    seen.set(id, { raw, id, inCorpus: inC, exists: !!r, metin: r?.metin });
  };
  for (const m of text.matchAll(/m:(\d{3,4})\/(\d+[A-Za-z]?)/g)) add(m[1], m[2], m[0]);
  for (const m of text.matchAll(/\b(\d{3,4})\s*(?:sayılı[^.\n]{0,100}?|s\.\s*K\.?\s*|K\.?\s*)?(?:m\.|md\.|madde|maddesi)\s*(\d+(?:\/[A-Za-z])?)/gi)) {
    if (/^(19|20)\d\d$/.test(m[1])) continue; add(m[1], m[2].replace("/", ""), m[0]);
  }
  for (const m of text.matchAll(/\b(TKHK|TBK|HMK|TTK|TMK|İİK|ABK|SGK)\s*(?:m\.|md\.|madde)\s*(\d+(?:\/[A-Za-z])?)/g)) add(ABBR[m[1]], m[2].replace("/", ""), m[0]);
  for (const [re, law] of NAMES) for (const m of text.matchAll(new RegExp(re.source + "[^.\\n]{0,25}?(?:m\\.|md\\.|madde)\\s*(\\d+)", "gi"))) add(law, m[1], m[0]);
  const karar: Karar[] = [];
  for (const m of text.matchAll(/(\d{4}\s*\/\s*\d+)\s*E\.?[^\n]{0,40}?(\d{4}\s*\/\s*\d+)\s*K/g)) {
    const esas = m[1].replace(/\s/g, ""), kn = m[2].replace(/\s/g, "");
    karar.push({ raw: m[0], esas, kararNo: kn, found: !!db.prepare("select 1 from karar where esas=? and karar_no=?").get(esas, kn) });
  }
  for (const m of text.matchAll(/k:(?:ygt|bam)-[a-z0-9-]+/g)) karar.push({ raw: m[0], esas: "", kararNo: "", found: !!db.prepare("select 1 from karar where id=?").get(m[0]) });
  return { madde: [...seen.values()], karar };
}
