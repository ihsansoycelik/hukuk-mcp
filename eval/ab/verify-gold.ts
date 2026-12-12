import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
const db = new DatabaseSync("data/build/hukuk.db", { readOnly: true });
let bad = 0;
for (const l of readFileSync("eval/ab/scenarios.jsonl", "utf8").trim().split("\n")) {
  const s = JSON.parse(l);
  for (const g of s.gold) for (const k of g.kanit) {
    let ok = false, why = "";
    if (k.madde) { const r = db.prepare("select metin from madde where id=?").get(k.madde) as any; ok = !!r && r.metin.replace(/\s+/g, " ").includes(k.icerir); why = r ? "metin yok" : "madde yok"; }
    else { const r = db.prepare("select deger from kural_parametre where kural_id=? and anahtar=? and gecerlilik_bas=?").get(...k.param) as any; ok = !!r && String(JSON.parse(r.deger)) === k.deger; why = "param"; }
    if (!ok) { bad++; console.log("YANLIŞ", s.id, JSON.stringify(k), why); }
  }
}
console.log(bad ? `${bad} kanıt doğrulanamadı` : "tüm gold kanıtları veritabanında doğrulandı");
