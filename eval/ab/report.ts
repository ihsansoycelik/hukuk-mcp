import { readFileSync, readdirSync } from "node:fs";
const DIR = process.argv[2] ?? "eval/ab/results";
const sc = new Map(readFileSync(process.env.AB_SET ?? "eval/ab/scenarios.jsonl", "utf8").trim().split("\n").map(l => JSON.parse(l)).map(s => [s.id, s]));
const rows: string[] = [];
const pct = (a: number, b: number) => b ? `${(100 * a / b).toFixed(0)}% (${a}/${b})` : "-";
for (const f of readdirSync(DIR).filter(f => f.startsWith("judged-")).sort()) {
  const j = JSON.parse(readFileSync(`${DIR}/${f}`, "utf8"));
  const ans = JSON.parse(readFileSync(`${DIR}/answers-${f.slice(7)}`, "utf8"));
  let g = 0, gOk = 0, gWrong = 0, gMiss = 0, c = 0, cOk = 0, cBad = 0, phantom = 0, kar = 0, karFound = 0, hedge = 0, n = 0, conf = 0, tools = 0, crit = 0, critOk = 0;
  for (const r of j.results) {
    if (!r.judge) continue; n++;
    const s = sc.get(r.id); const a = ans.results.find((x: any) => x.id === r.id);
    if (a?.calls?.length) tools++;
    s.gold.forEach((gf: any, i: number) => { const v = r.judge.gercekler?.find((x: any) => x.i === i)?.karar; g++; if (v === "dogru") gOk++; else if (v === "yanlis") gWrong++; else gMiss++; if (gf.kritik) { crit++; if (v === "dogru") critOk++; } });
    conf += r.judge.kesin_yanlis ?? 0; if (r.judge.temkinli) hedge++;
    for (const m of r.cites.madde) { if (!m.inCorpus) continue; c++; if (!m.exists) phantom++; }
    for (const x of r.judge.atiflar ?? []) { if (x.karar === "destekler") cOk++; else if (x.karar === "alakasiz" || x.karar === "celisir") cBad++; }
    for (const k of r.cites.karar) { kar++; if (k.found) karFound++; }
  }
  rows.push(`| ${j.model} | ${j.arm} | ${pct(gOk, g)} | ${pct(critOk, crit)} | ${gWrong} | ${gMiss} | ${conf} | ${phantom}/${c} | ${cBad} | ${karFound}/${kar} | ${tools}/${n} |`);
}
console.log("| model | kol | gold doğru | kritik doğru | yanlış | eksik | çekincesiz yanlış | olmayan madde | alakasız/çelişen atıf | karar korpusta | araç kullanılan |\n|---|---|---|---|---|---|---|---|---|---|---|\n" + rows.join("\n"));
