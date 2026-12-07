#!/usr/bin/env node
/**
 * Korpus bütünlük kapısı.
 *
 *   node scripts/check-korpus.ts --profil fixture data/build/fixture.db
 *   node scripts/check-korpus.ts --profil yayin data/build/hukuk.db
 *   node scripts/check-korpus.ts --profil acilis data/build/hukuk.db
 *
 * Çıkış: 0 = geçti, 1 = başarısız. JSON özet --json ile stdout'a.
 */
import { korpusKontrol, type KorpusProfil } from "../packages/mcp-server/src/korpusKontrol.ts";

const args = process.argv.slice(2);
const json = args.includes("--json");
const i = args.indexOf("--profil");
const profilHam = i >= 0 ? args[i + 1] : "acilis";
const profil = (profilHam ?? "acilis") as KorpusProfil;
if (!["acilis", "fixture", "yayin"].includes(profil)) {
  process.stderr.write(`bilinmeyen profil: ${profil}\n`);
  process.exit(2);
}
const yol = args.find((a, idx) => !a.startsWith("--") && !(i >= 0 && idx === i + 1));
if (!yol) {
  process.stderr.write("kullanım: node scripts/check-korpus.ts --profil fixture|yayin|acilis <db>\n");
  process.exit(2);
}

const r = korpusKontrol(yol, profil);
if (json) {
  process.stdout.write(JSON.stringify(r, null, 2) + "\n");
} else {
  const s = r.sayim;
  process.stdout.write(
    `${r.ok ? "OK" : "FAIL"} ${profil} ${yol}\n` +
      `  surum=${s.surum ?? "yok"} mevzuat=${s.mevzuat} madde=${s.madde} karar=${s.karar} ` +
      `dugum=${s.dugum} kart=${s.kart} param=${s.kural_parametre} hash=${r.ozetHash}\n`,
  );
  for (const h of r.hatalar) process.stdout.write(`  - ${h}\n`);
}
process.exit(r.ok ? 0 : 1);
