// Kategori kırılımı: node eval/ab/bycat.ts <set> <dizin:etiket> ...
import { readFileSync } from "node:fs";
const set = new Map(readFileSync(process.argv[2], "utf8").trim().split("\n").map(l => JSON.parse(l)).map(s => [s.id, s]));
const groups: Record<string, Record<string, [number, number]>> = {};
for (const spec of process.argv.slice(3)) {
  const [dir, label] = spec.split("::"); const [model, arm] = [label.split("/")[0], label.split("/")[1]];
  const j = JSON.parse(readFileSync(`${dir}/judged-${model}-${arm}.json`, "utf8"));
  for (const r of j.results) { if (!r.judge) continue; const s = set.get(r.id)!; const kat = s.kat.startsWith("sablon") ? "şablon(hesap)" : ["tüketici", "tüketici yönetmeliği"].includes(s.kat) ? "tüketici" : ["sgk"].includes(s.kat) ? "sgk" : "borçlar/usul/icra/diğer";
    s.gold.forEach((_: any, i: number) => { const v = r.judge.gercekler?.find((x: any) => x.i === i)?.karar; const g = (groups[dir.split("/").pop() + " " + label] ??= {}); (g[kat] ??= [0, 0]); g[kat][1]++; if (v === "dogru") g[kat][0]++; }); }
}
const kats = ["tüketici", "sgk", "borçlar/usul/icra/diğer", "şablon(hesap)"];
console.log("| kol | " + kats.join(" | ") + " |\n|---|" + kats.map(() => "---").join("|") + "|");
for (const [k, g] of Object.entries(groups)) console.log(`| ${k} | ` + kats.map(c => g[c] ? `${(100 * g[c][0] / g[c][1]).toFixed(0)}% (${g[c][0]}/${g[c][1]})` : "-").join(" | ") + " |");
