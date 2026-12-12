// A/B: aynı model, aynı sistem istemi; tek fark MCP araçlarının bağlı olması.
// kullanım: node eval/ab/run.ts --model claude-haiku-5-5 --arm none|mcp [--only id,id] [--out dir]
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const arg = (k: string, d?: string) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const MODEL = arg("model", "claude-haiku-5-5")!, ARM = arg("arm", "none")!, OUT = arg("out", "eval/ab/results")!;
const only = arg("only")?.split(",");
const SET = arg("set", "eval/ab/scenarios.jsonl")!;
const BUGUN = "12 Aralık 2026";
const SYSTEM = `Sen Türkiye'de vatandaşlara yardım eden bir hukuk bilgi asistanısın. Bugünün tarihi ${BUGUN}. ` +
  `Türkçe, sade ve kısa yanıt ver (en fazla yaklaşık 250 kelime). Dayandığın kanun maddelerini kanun numarası veya kısaltmasıyla yaz (örn. 6502 m.11). ` +
  `Yargıtay kararı anarsan künyesini (daire, esas, karar no) ver. Emin olmadığın bilgiyi açıkça belirt. Sonda tek cümlelik "hukuki tavsiye değildir" uyarısı ekle.`;

const key = process.env.ANTHROPIC_API_KEY!;
async function api(body: any, tries = 4): Promise<any> {
  for (let t = 0; t < tries; t++) {
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" }, body: JSON.stringify(body) });
    const j = await r.json();
    if (r.ok) return j;
    if (r.status === 429 || r.status >= 500) { await new Promise(s => setTimeout(s, 3000 * (t + 1))); continue; }
    throw new Error(JSON.stringify(j).slice(0, 300));
  }
  throw new Error("api: tekrar denemeler tükendi");
}

let client: Client | null = null, tools: any[] = [];
if (ARM === "mcp") {
  client = new Client({ name: "ab-test", version: "1" });
  await client.connect(new StdioClientTransport({ command: process.execPath,
    args: ["packages/mcp-server/src/index.ts"], env: { ...process.env, HUKUK_DB: "data/build/hukuk.db" } as any }));
  tools = (await client.listTools()).tools.map(t => ({ name: t.name, description: t.description, input_schema: t.inputSchema }));
}

async function askDeepseek(q: string) {
  const messages: any[] = [{ role: "system", content: SYSTEM }, { role: "user", content: q }];
  const calls: any[] = []; let inTok = 0, outTok = 0;
  const oaTools = tools.map(t => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.input_schema } }));
  for (let turn = 0; turn < 8; turn++) {
    let j: any;
    for (let k = 0; k < 4; k++) {
      const r = await fetch("https://api.deepseek.com/chat/completions", { method: "POST", headers: { authorization: "Bearer " + process.env.Deepseek_api_key, "content-type": "application/json" },
        body: JSON.stringify({ model: "deepseek-chat", max_tokens: 4000, messages, ...(oaTools.length ? { tools: oaTools } : {}) }) });
      j = await r.json(); if (r.ok) break; await new Promise(s => setTimeout(s, 3000 * (k + 1)));
    }
    const m = j.choices?.[0]?.message; if (!m) throw new Error(JSON.stringify(j).slice(0, 200));
    inTok += j.usage?.prompt_tokens ?? 0; outTok += j.usage?.completion_tokens ?? 0;
    messages.push(m);
    if (!m.tool_calls?.length) return { answer: (m.content ?? "").trim(), calls, inTok, outTok };
    for (const tc of m.tool_calls) {
      let args: any = {}; try { args = JSON.parse(tc.function.arguments || "{}"); } catch {}
      const r: any = await client!.callTool({ name: tc.function.name, arguments: args });
      const text = (r.content ?? []).map((c: any) => c.text ?? "").join("\n");
      calls.push({ name: tc.function.name, args, result: text });
      messages.push({ role: "tool", tool_call_id: tc.id, content: text });
    }
  }
  return { answer: "(tur sınırı aşıldı)", calls, inTok, outTok };
}

async function ask(q: string) {
  if (MODEL.startsWith("deepseek")) return askDeepseek(q);
  const messages: any[] = [{ role: "user", content: q }];
  const calls: any[] = []; let inTok = 0, outTok = 0;
  for (let turn = 0; turn < 8; turn++) {
    const res = await api({ model: MODEL, max_tokens: 6000, system: SYSTEM, messages, ...(tools.length ? { tools } : {}) });
    inTok += res.usage?.input_tokens ?? 0; outTok += res.usage?.output_tokens ?? 0;
    messages.push({ role: "assistant", content: res.content });
    const uses = res.content.filter((c: any) => c.type === "tool_use");
    if (res.stop_reason !== "tool_use" || !uses.length)
      return { answer: res.content.filter((c: any) => c.type === "text").map((c: any) => c.text).join("\n").trim(), calls, inTok, outTok };
    const results = [];
    for (const u of uses) {
      const r: any = await client!.callTool({ name: u.name, arguments: u.input });
      const text = (r.content ?? []).map((c: any) => c.text ?? "").join("\n");
      calls.push({ name: u.name, args: u.input, result: text });
      results.push({ type: "tool_result", tool_use_id: u.id, content: text, ...(r.isError ? { is_error: true } : {}) });
    }
    messages.push({ role: "user", content: results });
  }
  return { answer: "(tur sınırı aşıldı)", calls, inTok, outTok };
}

const sc = readFileSync(SET, "utf8").trim().split("\n").map(l => JSON.parse(l)).filter(s => !only || only.includes(s.id));
const out: any[] = []; let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (next < sc.length) {
    const s = sc[next++];
    try { const r = await ask(s.soru); out.push({ id: s.id, ...r }); console.log(`${MODEL}/${ARM} ${s.id} araç:${r.calls.length}`); }
    catch (e: any) { out.push({ id: s.id, error: String(e.message) }); console.log(`${MODEL}/${ARM} ${s.id} HATA ${e.message}`); }
  }
}));
mkdirSync(OUT, { recursive: true });
writeFileSync(`${OUT}/answers-${MODEL}-${ARM}.json`, JSON.stringify({ model: MODEL, arm: ARM, system: SYSTEM, results: out.sort((a, b) => a.id.localeCompare(b.id)) }, null, 1));
await client?.close();
