# hukuk-mcp: Turkish Law MCP Server (Türk Hukuku MCP)

[![npm](https://img.shields.io/npm/v/hukuk-mcp)](https://www.npmjs.com/package/hukuk-mcp) [![npm downloads](https://img.shields.io/npm/dm/hukuk-mcp)](https://www.npmjs.com/package/hukuk-mcp) [![license](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**Türkçe** | [English](#english)

---

## Türkçe

hukuk-mcp, tüketici hukuku ve SGK için bir MCP sunucusu (Turkish law MCP server). Olayı anlatırsınız,
sunucu haklarınızı, sürelerinizi, başvuracağınız merciyi ve kaynak maddeleri tek yanıtta verir.

İnternetsiz çalışır ve sorgu sırasında LLM çağırmaz. Süreleri ve parasal sınırları kural motoru hesaplar.
Korpus pakete gömülü: 14 kanun, 5.266 madde, 3.018 Yargıtay ve BAM kararı (26 Kasım 2026 itibarıyla).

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

HTTP ile çalıştırmak için: `npx -y hukuk-mcp --http 8787` (`http://127.0.0.1:8787/mcp`, durumsuz, yalnız POST).
Dışarı açacaksanız önüne TLS ve erişim kontrolü koyun.

### Kurmadan deneyin

[![hukuk-mcp MCP server](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp/badges/card.svg)](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp)

[Glama sayfasında](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp) araçlara ve kalite puanına
bakabilir, sunucuyu [MCP Inspector](https://glama.ai/mcp/inspector) ile tarayıcıda deneyebilirsiniz.

### Araçlar

| Araç | Ne yapar |
| --- | --- |
| `hukuk_sor` | Olayı alır; özet, kurallar, haklar, yol haritası, eksik bilgiler ve örnek kararları döner |
| `derinles` | Madde, karar ya da konuyu kimliğiyle açar, ör. `m:6502/11` |
| `ara` | Yargıtay ve BAM kararlarında arar (mahkeme ve yıl süzgeci var) |
| `hesapla` | Tek bir süre, eşik ya da merci kuralını hesaplar |
| `dogrula` | Metindeki kanun ve karar atıflarının korpusta olup olmadığına bakar |

Hepsi salt okunur. `hukuk_sor`, `hesapla` ve `dogrula` metnin yanında `structuredContent` da döner.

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

Tüketici hukuku (6502 ve bağlantılı TBK, HMK, HAUK, İİK hükümleri) ve sosyal güvenlik (5510, 4447):
ayıplı mal ve hizmet, cayma, mesafeli satış, abonelik, kredi kartı aidatı, paket tur, devre tatil,
işsizlik ödeneği, GSS prim borcu, iş kazası, hizmet tespiti, SGK kararına itiraz.

Kira, iş hukuku (kıdem, ihbar), ceza ve aile hukuku kapsam dışı. Sunucu bunu söyler, konu uydurmaz.

### Sınırlar

- Korpus tüm içtihat değil. Yanıttaki kararlar örnektir, emsal taramasının yerini tutmaz.
- Bazı kural parametreleri `[teyit bekliyor]` etiketli: değer kaynaklı ama avukat onayından geçmedi.
- Yönetmelikler korpusta yok. Kararların tam metni saklanmaz, kaynak bağlantısı verilir.
- `dogrula` yalnız atfın var olup olmadığına bakar; maddenin içeriğinin doğru aktarılıp aktarılmadığını denetlemez.
- Yanıtlar korpus tarihine kadar geçerlidir.

Ölçümler ve nasıl üretildikleri: [eval/README.md](eval/README.md). Benzer projelerle karşılaştırma:
[docs/RAKIPLER.md](docs/RAKIPLER.md). Açık kaynak yol haritası: [docs/PLAN-OSS.md](docs/PLAN-OSS.md).
Grant / maintainer programı planı: [docs/PLAN-GRANT.md](docs/PLAN-GRANT.md).
Başvuru paketi: [docs/BASVURU.md](docs/BASVURU.md). Kamu yol haritası: [docs/ROADMAP.md](docs/ROADMAP.md).

### Gizlilik

Soru hiçbir yere gönderilmez. Telemetri ve kalıcı log yok. İnternet yalnız korpus derlenirken kullanılır.

### Yasal uyarı

Bu araç hukuki danışmanlık vermez. Zamanaşımı, haciz, tahliye, işten çıkarma gibi durumlarda bir
avukata ya da baroya (adli yardım) başvurun.

### Kaynaktan derleme

```bash
git clone https://github.com/ihsansoycelik/hukuk-mcp && cd hukuk-mcp
pnpm install
python3 pipeline/collect/bedesten.py   # kararlar, saniyede 1 istek
pnpm build:data                        # kanunlar ve atıf grafiği, data/build/hukuk.db
pnpm check                             # typecheck, testler, kabul testi
```

Veri kaynakları: [mevzuat.gov.tr](https://www.mevzuat.gov.tr),
[bedesten.adalet.gov.tr](https://bedesten.adalet.gov.tr), [resmigazete.gov.tr](https://www.resmigazete.gov.tr).
Erişim kuralları [ADR-001](docs/adr/ADR-001-kaynak-erisim.md) içinde. Korpus her gün Resmî Gazete'ye
karşı izlenir; yayın adımları [docs/YAYIN.md](docs/YAYIN.md) içinde.

### Lisans

Kod MIT ([LICENSE](LICENSE)). Korpus için [DATA-LICENSE.md](DATA-LICENSE.md). Katkı:
[CONTRIBUTING.md](CONTRIBUTING.md). Davranış: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
Yönetişim: [GOVERNANCE.md](GOVERNANCE.md). Destek: [SUPPORT.md](SUPPORT.md). Güvenlik:
[SECURITY.md](SECURITY.md). Değişiklikler: [CHANGELOG.md](CHANGELOG.md).

---

## English

[Türkçe](#türkçe) | **English**

hukuk-mcp is an MCP server for Turkish consumer law and social security (SGK). You describe a
situation and get back your rights, the deadlines, the authority to apply to, and the cited
articles, all in one call.

It runs offline and never calls an LLM while answering. A rule engine computes the deadlines and
money thresholds. The corpus ships inside the npm package as a compiled SQLite database: 14
statutes, 5,266 articles, 3,018 Court of Cassation (Yargıtay) and appeal court (BAM) decisions, as
of 26 November 2026.

```bash
npx -y hukuk-mcp
```

![hukuk_sor answering a recurring gearbox defect in a new car, with cited articles](docs/demo.svg)

Trimmed from real server output (`node scripts/demo-svg.ts`). The server answers in Turkish.

### Why it exists

Most Turkish-law MCP servers fetch live documents and expose a lot of search tools. This one
compiles the corpus once and answers locally. It has five tools, a token budget, and fixed rules
for limitation periods, consumer arbitration thresholds, mediation prerequisites and SGK
timelines. Every citation is an id that exists in the database (`m:6502/11`, `k:ygt-…`).

Measurements and notes on similar projects (in Turkish): [docs/RAKIPLER.md](docs/RAKIPLER.md) and
[bench/report.md](bench/report.md). Open-source roadmap: [docs/PLAN-OSS.md](docs/PLAN-OSS.md).
Grant / maintainer-program plan: [docs/PLAN-GRANT.md](docs/PLAN-GRANT.md).
Application pack: [docs/BASVURU.md](docs/BASVURU.md). Public roadmap: [docs/ROADMAP.md](docs/ROADMAP.md).

### Install

Requires Node.js 22.13 or newer.

```bash
claude mcp add hukuk -- npx -y hukuk-mcp
```

Other clients (Cursor, Claude Desktop, VS Code, Windsurf):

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

Claude Desktop users can grab `hukuk-mcp.mcpb` from the
[Releases](https://github.com/ihsansoycelik/hukuk-mcp/releases) page. For the Claude Code plugin, run
`/plugin marketplace add ihsansoycelik/hukuk-mcp`, then `/plugin install hukuk@hukuk-mcp`.

To serve it over HTTP: `npx -y hukuk-mcp --http 8787`, which listens on `http://127.0.0.1:8787/mcp`
(stateless, POST only). If you expose it beyond localhost, put TLS and access control in front.

### Try it without installing

[![hukuk-mcp MCP server](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp/badges/card.svg)](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp)

On [Glama](https://glama.ai/mcp/servers/ihsansoycelik/hukuk-mcp) you can look at the tools and the
quality score, and test the server in the browser with [MCP Inspector](https://glama.ai/mcp/inspector).

### Tools

| Tool | What it does |
| --- | --- |
| `hukuk_sor` | Takes a situation; returns a summary, rules, rights, a roadmap, missing facts and sample decisions |
| `derinles` | Opens an article, decision or topic by id, e.g. `m:6502/11` |
| `ara` | Searches Yargıtay and BAM decisions, with court and year filters |
| `hesapla` | Runs one deadline, threshold or competent-authority rule |
| `dogrula` | Checks whether the statute and decision citations in a text exist in the corpus |

All of them are read-only. `hukuk_sor`, `hesapla` and `dogrula` also return `structuredContent`
next to the text.

### Scope and limits

Covered: consumer law (Law 6502 and the related provisions of the Code of Obligations, Code of Civil
Procedure, and Enforcement and Bankruptcy Law) and social security (Laws 5510 and 4447). Rent,
labour law (severance and notice pay), criminal law and family law are out of scope. The server says
so and does not make up an answer.

- The corpus is not all case law. Decisions in an answer are examples, not a precedent search.
- Some rule parameters carry a `[teyit bekliyor]` ("awaiting confirmation") tag: the value is
  sourced but no lawyer has reviewed it yet.
- Regulations are not in the corpus. Full decision texts are not stored, only links to the source.
- `dogrula` checks that a citation exists. It does not check that the article is described correctly.
- Answers are valid as of the corpus date.

This is not legal advice. For limitation periods, seizure, eviction or dismissal, talk to a lawyer
or your bar association's legal aid office.

### Privacy

Your question is not sent anywhere. There is no telemetry and no persistent log. The internet is
used only when the corpus is built.

### License

Code: MIT ([LICENSE](LICENSE)). Corpus: [DATA-LICENSE.md](DATA-LICENSE.md). Contributing:
[CONTRIBUTING.md](CONTRIBUTING.md). Code of conduct: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
Governance: [GOVERNANCE.md](GOVERNANCE.md). Support: [SUPPORT.md](SUPPORT.md). Security:
[SECURITY.md](SECURITY.md). Changes: [CHANGELOG.md](CHANGELOG.md).
