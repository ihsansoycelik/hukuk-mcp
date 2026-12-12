# hukuk-mcp: Turkish Law MCP Server

[![npm](https://img.shields.io/npm/v/hukuk-mcp)](https://www.npmjs.com/package/hukuk-mcp)
[![npm downloads](https://img.shields.io/npm/dm/hukuk-mcp)](https://www.npmjs.com/package/hukuk-mcp)
[![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![no LLM on query path](https://img.shields.io/badge/query%20path-no%20LLM-darkgreen)](#why-it-exists)

**English** | [Türkçe](#türkçe)

Offline MCP server for Turkish consumer law and SGK (social security). You describe a
situation; one call returns rights, deadlines, the competent forum, and **resolvable
citations** to statutes and decisions — no LLM on the query path, no telemetry.

```bash
npx -y hukuk-mcp
```

```bash
claude mcp add hukuk -- npx -y hukuk-mcp
```

```toml
# ~/.codex/config.toml
[mcp_servers.hukuk]
command = "npx"
args = ["-y", "hukuk-mcp"]
```

![hukuk_sor answering a recurring gearbox defect in a new car, with cited articles](docs/demo.svg)

Trimmed from real server output (`node scripts/demo-svg.ts`). Answers are in Turkish.
Corpus in the package: 14 statutes and 14 consumer regulations, 5,579 articles, 3,018 Court of Cassation and BAM
decisions (as of 26 November 2026). Steady-state p95 ≈ 22 ms; routing top-1 97.4%
(ÖLÇÜLDÜ). Case-law Recall@5 is **50.1%** — the one open quality gate (`docs/KALITE.md`).

### Why it exists

Most Turkish-law MCP servers fetch live documents and expose many search tools. This one
**compiles once, answers locally**: five tools, a token budget, rule-computed limitation
periods and thresholds. Every legal sentence carries an id that exists in the database
(`m:6502/11`, `k:ygt-…`).

Grant / discovery plan: [docs/PLAN-GRANT.md](docs/PLAN-GRANT.md) · Application pack:
[docs/BASVURU.md](docs/BASVURU.md) · Evidence: [docs/evidence/](docs/evidence/) · Public
roadmap: [docs/ROADMAP.md](docs/ROADMAP.md).

### Install (other clients)

Requires Node.js 22.13+. Cursor / Claude Desktop / VS Code / Windsurf:

```json
{
  "mcpServers": {
    "hukuk": { "command": "npx", "args": ["-y", "hukuk-mcp"] }
  }
}
```

Claude Desktop: `hukuk-mcp.mcpb` on
[Releases](https://github.com/ihsansoycelik/hukuk-mcp/releases). Claude Code plugin:
`/plugin marketplace add ihsansoycelik/hukuk-mcp`, then `/plugin install hukuk@hukuk-mcp`.

HTTP: `npx -y hukuk-mcp --http 8787` → `http://127.0.0.1:8787/mcp` (stateless, POST only).
Put TLS and access control in front if you expose it.

### Try without installing

[![hukuk-mcp MCP server](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp/badges/card.svg)](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp)

[Glama](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp) ·
[MCP Inspector](https://glama.ai/mcp/inspector).

### Tools

| Tool | What it does |
| --- | --- |
| `hukuk_sor` | Situation → summary, rules, rights, roadmap, missing facts, sample decisions |
| `derinles` | Open article / decision / topic by id (`m:6502/11`) |
| `ara` | Search Yargıtay and BAM decisions (experimental: Recall@5 below gate) |
| `hesapla` | One deadline, threshold, or competent-authority rule |
| `dogrula` | Check that statute/decision citations exist in the corpus |

All read-only. `hukuk_sor`, `hesapla`, and `dogrula` also return `structuredContent`.

### Scope and limits

Covered: consumer law (6502 and related TBK/HMK/İİK provisions) and social security
(5510, 4447). Rent, labour severance, criminal and family law are out of scope.

- Decisions in an answer are examples, not a full precedent search.
- Some parameters are tagged `[teyit bekliyor]` (sourced, not lawyer-confirmed).
- Regulations (`y:`) are not in the corpus yet.
- Not legal advice. For limitation, seizure, eviction, or dismissal, see a lawyer or legal aid.

### Privacy

Your question is not sent anywhere. No telemetry, no persistent log. Network is used only
when building the corpus.

### Contributors

<!-- ALL-CONTRIBUTORS-LIST:START -->
<!-- Lead maintainer; external contributors welcome via good-first-issue and data/ornekler. -->
| | |
| --- | --- |
| [ihsansoycelik](https://github.com/ihsansoycelik) | Lead maintainer |
<!-- ALL-CONTRIBUTORS-LIST:END -->

Code-free path: add one citizen-language question under
[`data/ornekler/`](data/ornekler/README.md). Issue list:
[`docs/evidence/good-first-issues.md`](docs/evidence/good-first-issues.md).

### License

Code: MIT ([LICENSE](LICENSE)). Corpus: [DATA-LICENSE.md](DATA-LICENSE.md).
[CONTRIBUTING](CONTRIBUTING.md) · [CODE_OF_CONDUCT](CODE_OF_CONDUCT.md) ·
[GOVERNANCE](GOVERNANCE.md) · [SUPPORT](SUPPORT.md) · [SECURITY](SECURITY.md) ·
[CHANGELOG](CHANGELOG.md).

---

## Türkçe

[English](#hukuk-mcp-turkish-law-mcp-server) | **Türkçe**

hukuk-mcp, tüketici hukuku ve SGK için bir MCP sunucusudur. Olayı anlatırsınız; sunucu
haklarınızı, sürelerinizi, başvuracağınız merciyi ve kaynak maddeleri tek yanıtta verir.

İnternetsiz çalışır ve **sorgu sırasında LLM çağırmaz**. Süreleri ve parasal sınırları kural
motoru hesaplar. Korpus pakete gömülü: 14 kanun ve 14 tüketici yönetmeliği, 5.579 madde, 3.018 Yargıtay ve BAM kararı
(26 Kasım 2026 itibarıyla).

```bash
npx -y hukuk-mcp
```

![hukuk_sor: sıfır araçta tekrarlayan şanzıman arızası için kaynaklı yanıt](docs/demo.svg)

Demo gerçek sunucu çıktısından kısaltıldı: `node scripts/demo-svg.ts`.

### Kurulum

Node.js 22.13 veya üstü gerekir.

```bash
claude mcp add hukuk -- npx -y hukuk-mcp
```

Diğer istemciler (Claude Desktop, Cursor, VS Code, Windsurf):

```json
{
  "mcpServers": {
    "hukuk": { "command": "npx", "args": ["-y", "hukuk-mcp"] }
  }
}
```

Codex (`~/.codex/config.toml`):

```toml
[mcp_servers.hukuk]
command = "npx"
args = ["-y", "hukuk-mcp"]
```

Claude Desktop için [Sürümler](https://github.com/ihsansoycelik/hukuk-mcp/releases) sayfasında
`hukuk-mcp.mcpb` paketi var. Claude Code eklentisi için:
`/plugin marketplace add ihsansoycelik/hukuk-mcp`, sonra `/plugin install hukuk@hukuk-mcp`.

HTTP: `npx -y hukuk-mcp --http 8787` (`http://127.0.0.1:8787/mcp`, durumsuz, yalnız POST).
Dışarı açacaksanız önüne TLS ve erişim kontrolü koyun.

### Kurmadan deneyin

[![hukuk-mcp MCP server](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp/badges/card.svg)](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp)

[Glama](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp) ·
[MCP Inspector](https://glama.ai/mcp/inspector).

### Araçlar

| Araç | Ne yapar |
| --- | --- |
| `hukuk_sor` | Olay → özet, kurallar, haklar, yol haritası, eksik bilgiler, örnek kararlar |
| `derinles` | Madde, karar ya da konuyu kimliğiyle açar (`m:6502/11`) |
| `ara` | Yargıtay ve BAM araması (deneysel: Recall@5 kapının altında) |
| `hesapla` | Tek süre, eşik veya merci kuralı |
| `dogrula` | Metindeki atıfların korpusta olup olmadığı |

Hepsi salt okunur. `hukuk_sor`, `hesapla` ve `dogrula` ayrıca `structuredContent` döner.

### Örnek

*"Bayiden aldığım sıfır arabanın şanzımanı 3 ayda 4 kez arıza yaptı, paramı geri alabilir
miyim?"* (tutar 250.000 TL, teslim 1 Haziran 2026). Kısaltılmış çıktı:

```text
ÖZET
Satın aldığınız araçta teslimden sonra ortaya çıkan arıza ayıplı mal sayılabilir; bu durumda
satıcıya karşı dört seçimlik haktan birini kullanabilirsiniz [m:6502/11]. …
KURALLAR
- gorevli_merci: tuketici_mahkemesi (sınır 186.000,00 TL)
- arabuluculuk_dava_sarti: gerekli (m.73/A)
- ayip_zamanasimi: 01.06.2028 (m.12/1)
- harc_durumu: muaf (m.73/2)
YOL
1) Satıcıya yazılı bildirim yapın ve dört haktan hangisini seçtiğinizi açıkça yazın [m:6502/11]
…
KARARLAR
- k:ygt-3hd-2025-3587-2026-1707 (3. Hukuk Dairesi, 30.03.2026, onama)
```

### Kapsam

Tüketici hukuku (6502 ve bağlantılı TBK, HMK, HAUK, İİK) ve sosyal güvenlik (5510, 4447).
Kira, iş hukuku (kıdem, ihbar), ceza ve aile hukuku kapsam dışı.

### Sınırlar

- Korpus tüm içtihat değil. Yanıttaki kararlar örnektir.
- Bazı parametreler `[teyit bekliyor]`: kaynaklı ama avukat onayından geçmedi.
- Yönetmelikler (`y:`): 14 tüketici yönetmeliği, 313 madde (Mesafeli Sözleşmeler, Tüketici Kredisi, Paket Tur ve diğerleri). Yalnız güncel hâl tutulur; sürüm geçmişi yok. Kararların tam metni saklanmaz.
- `dogrula` yalnız atfın varlığını bakar.
- Yanıtlar korpus tarihine kadar geçerlidir. **Hukuki danışmanlık değildir.**

Ölçümler: [eval/README.md](eval/README.md) · [docs/KALITE.md](docs/KALITE.md) ·
[docs/RAKIPLER.md](docs/RAKIPLER.md) · [docs/PLAN-OSS.md](docs/PLAN-OSS.md) ·
[docs/PLAN-GRANT.md](docs/PLAN-GRANT.md) · [docs/BASVURU.md](docs/BASVURU.md) ·
[docs/ROADMAP.md](docs/ROADMAP.md).

### Gizlilik

Soru hiçbir yere gönderilmez. Telemetri ve kalıcı log yok.

### Kaynaktan derleme

```bash
git clone https://github.com/ihsansoycelik/hukuk-mcp && cd hukuk-mcp
pnpm install
python3 pipeline/collect/bedesten.py   # kararlar, saniyede 1 istek
pnpm build:data                        # kanunlar ve atıf grafiği, data/build/hukuk.db
pnpm check                             # typecheck, testler, kabul testi
```

Kaynaklar: [mevzuat.gov.tr](https://www.mevzuat.gov.tr),
[bedesten.adalet.gov.tr](https://bedesten.adalet.gov.tr),
[resmigazete.gov.tr](https://www.resmigazete.gov.tr). Erişim: [ADR-001](docs/adr/ADR-001-kaynak-erisim.md).
Yayın: [docs/YAYIN.md](docs/YAYIN.md).

### Lisans

Kod MIT ([LICENSE](LICENSE)). Korpus: [DATA-LICENSE.md](DATA-LICENSE.md).
[CONTRIBUTING](CONTRIBUTING.md) · [CODE_OF_CONDUCT](CODE_OF_CONDUCT.md) ·
[GOVERNANCE](GOVERNANCE.md) · [SUPPORT](SUPPORT.md) · [SECURITY](SECURITY.md) ·
[CHANGELOG](CHANGELOG.md).
