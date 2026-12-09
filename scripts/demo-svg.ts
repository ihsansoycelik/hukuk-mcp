#!/usr/bin/env node
/**
 * demo-svg — README'deki hareketli demoyu (docs/demo.svg) gerçek sunucu çıktısından üretir.
 *
 *   node scripts/demo-svg.ts                     # data/build/hukuk.db
 *   node scripts/demo-svg.ts --db /yol/hukuk.db --out docs/demo.svg
 *
 * Sunucu gerçek MCP stdio taşımasıyla başlatılır ve `hukuk_sor` çağrılır; SVG'deki her satır
 * yanıttan alınır, yalnız kısaltılır. `bugun` sabittir, böylece aynı korpus aynı SVG'yi üretir.
 */
import { writeFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { encode } from "gpt-tokenizer";

const argv = process.argv.slice(2);
const arg = (ad: string, varsayilan: string): string => {
  const i = argv.indexOf(`--${ad}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1]! : varsayilan;
};
const db = arg("db", process.env.HUKUK_DB ?? "data/build/hukuk.db");
const out = arg("out", "docs/demo.svg");

const SORU = "Bayiden aldığım sıfır arabanın şanzımanı 3 ayda 4 kez arıza yaptı, paramı geri alabilir miyim?";
const GIRDI = { ozet: SORU, tutar_tl: 250000, olay_tarihi: "2026-06-01", talep: "iade", bugun: "2026-12-09" };

const transport = new StdioClientTransport({
  command: process.execPath,
  args: [new URL("../packages/mcp-server/src/index.ts", import.meta.url).pathname],
  cwd: new URL("..", import.meta.url).pathname,
  env: { ...process.env, HUKUK_DB: db } as Record<string, string>,
  stderr: "ignore",
});
const client = new Client({ name: "demo-svg", version: "0" }, { capabilities: {} });
await client.connect(transport);
const r = (await client.callTool({ name: "hukuk_sor", arguments: GIRDI })) as { content: { text?: string }[] };
await client.close();
const yanit = r.content.map((c) => c.text ?? "").join("");

// ---- yanıttan bölümleri ayıkla -------------------------------------------------------------

const BASLIKLAR: Record<string, true> = {
  "ÖZET": true, KURALLAR: true, HAKLAR: true, YOL: true, "EKSİK OLGULAR": true, KARARLAR: true, "DİKKAT": true, DERINLES: true,
};
const bolumler = new Map<string, string[]>();
let aktif = "";
for (const satir of yanit.split("\n")) {
  if (BASLIKLAR[satir.trim()]) {
    aktif = satir.trim();
    bolumler.set(aktif, []);
  } else if (aktif && satir.trim()) {
    bolumler.get(aktif)!.push(satir.trim());
  }
}
const bolum = (ad: string): string[] => {
  const b = bolumler.get(ad);
  if (!b?.length) throw new Error(`yanıtta ${ad} bölümü yok; korpus veya biçim değişmiş`);
  return b;
};

const GENISLIK = 104;
const kisalt = (s: string, n = GENISLIK): string => (s.length <= n ? s : s.slice(0, n - 1).trimEnd() + "…");
const sar = (s: string, n: number, en: number): string[] => {
  const satirlar: string[] = [];
  let simdiki = "";
  for (const k of s.split(" ")) {
    if ((simdiki + " " + k).trim().length > n) {
      satirlar.push(simdiki);
      simdiki = k;
    } else simdiki = (simdiki + " " + k).trim();
  }
  if (simdiki) satirlar.push(simdiki);
  return satirlar.length > en ? [...satirlar.slice(0, en - 1), kisalt(satirlar.slice(en - 1).join(" "), n)] : satirlar;
};

const ozet = bolum("ÖZET")[0]!.split(/(?<=\]\.)\s/)[0]!;
const kurallar = bolum("KURALLAR")
  .map((s) => s.replace(/^- /, "").split(" — ")[0]!)
  .filter((s) => !s.includes("belirsiz"));
const yol = bolum("YOL").slice(0, 3);
const karar = bolum("KARARLAR")[0]!.replace(/^- /, "").split(" — ")[0]!;
const token = encode(yanit).length;

type Satir = { metin: string; tur: "soru" | "baslik" | "govde" | "kimlik" | "soluk" | "bos" };
const satirlar: Satir[] = [
  { metin: "hukuk_sor", tur: "soluk" },
  ...sar(SORU, GENISLIK - 2, 2).map((s, i) => ({ metin: `${i ? "  " : "> "}${s}`, tur: "soru" as const })),
  { metin: "  tutar 250.000 TL · teslim 01.06.2026 · talep: iade", tur: "soluk" },
  { metin: "", tur: "bos" },
  { metin: "ÖZET", tur: "baslik" },
  ...sar(ozet, GENISLIK - 2, 2).map((s) => ({ metin: `  ${s}`, tur: "govde" as const })),
  { metin: "KURALLAR", tur: "baslik" },
  ...kurallar.map((s) => ({ metin: `  ${kisalt(s, GENISLIK - 2)}`, tur: "govde" as const })),
  { metin: "YOL", tur: "baslik" },
  ...yol.map((s) => ({ metin: `  ${kisalt(s, GENISLIK - 2)}`, tur: "govde" as const })),
  { metin: "KARARLAR", tur: "baslik" },
  { metin: `  ${kisalt(karar, GENISLIK - 2)}`, tur: "kimlik" },
  { metin: "", tur: "bos" },
  { metin: `${token} token · tek çağrı · çevrimdışı · sorgu yolunda LLM yok`, tur: "soluk" },
];

// ---- SVG -----------------------------------------------------------------------------------

const xml = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const SATIR_Y = 22;
const UST = 64;
const W = 900;
const H = UST + satirlar.length * SATIR_Y + 24;
const DONGU = 16; // s
const ADIM = 0.22; // s, satırlar arası
const BASLA = 1.4; // s, soru yazıldıktan sonra

const yuzde = (t: number): string => ((t / DONGU) * 100).toFixed(2);
const stiller: string[] = [];
const govde = satirlar
  .map((s, i) => {
    const y = UST + i * SATIR_Y;
    const t = i === 0 ? 0 : BASLA + (i - 1) * ADIM;
    stiller.push(
      `@keyframes s${i}{0%,${yuzde(t)}%{opacity:0}${yuzde(t + 0.15)}%,96%{opacity:1}100%{opacity:0}}.s${i}{animation:s${i} ${DONGU}s linear infinite}`,
    );
    const metin = xml(s.metin);
    // Resolvable ids ([m:6502/11], [k:…]) get the link colour, as in a client UI.
    const icerik =
      s.tur === "govde" || s.tur === "kimlik"
        ? metin.replace(/\[(?:m|k|t|s|a):[^\]]+\]/g, (m) => `<tspan class="id">${m}</tspan>`)
        : metin;
    return `<text x="24" y="${y}" class="${s.tur} s${i}" xml:space="preserve">${icerik}</text>`;
  })
  .join("\n");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="hukuk-mcp demo: ${xml(SORU)}">
<title>hukuk-mcp · hukuk_sor</title>
<style>
text{font:13.5px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;fill:#e6edf3}
.soru{fill:#ffffff;font-weight:600}.baslik{fill:#7ee787;font-weight:700}.soluk{fill:#8b949e}
.kimlik,.id{fill:#79c0ff}
${stiller.join("\n")}
@media (prefers-reduced-motion:reduce){text{animation:none!important;opacity:1}}
</style>
<rect width="${W}" height="${H}" rx="10" fill="#0d1117"/>
<circle cx="22" cy="20" r="6" fill="#ff5f57"/><circle cx="42" cy="20" r="6" fill="#febc2e"/><circle cx="62" cy="20" r="6" fill="#28c840"/>
<text x="${W / 2}" y="24" text-anchor="middle" class="soluk">npx -y hukuk-mcp</text>
${govde}
</svg>
`;
writeFileSync(out, svg);
process.stderr.write(`${out} yazıldı · ${satirlar.length} satır · ${token} token\n`);
