# Başvuru paketi: Codex for OSS ve benzeri programlar

> Tarih: 2026-12-09. Sayılar ÖLÇÜLDÜ (npm API, `git log`, `gh`) ya da BELGE etiketlidir.
> Bu belge pazarlama metni değil, başvuruda kullanılacak kanıt ve metin kaynağıdır.
> Çoklu program stratejisi, fazlar ve profesyonel OSS yüzeyi:
> [`PLAN-GRANT.md`](PLAN-GRANT.md). Kopyala-yapıştır EN anlatı:
> [`GRANT-NARRATIVE.md`](GRANT-NARRATIVE.md). Metrik anlık görüntüsü:
> [`evidence/metrics-2026-12.md`](evidence/metrics-2026-12.md).

## 0. Durum (dürüst özet)

| Gösterge | Değer | Kaynak |
| --- | --- | --- |
| Proje yaşı | 14 gün (ilk commit 2026-11-26) | `git log` |
| npm indirme (son hafta) | 73 | npm API |
| Yıldız / fork | 0 / 0 | `gh repo view` |
| Sürüm | 0.2.0 (npm, MCP Registry `server.json`) | `npm view` |
| Tedarik zinciri | SECURITY.md, lockfile ile sabit bağımlılıklar (Actions kullanılmıyor) | `SECURITY.md` |
| Kalite | Rota/kural/atıf ölçülü; içtihat Recall@5 %50,1 | `docs/KALITE.md` |

Sonuç: "yaygın kullanılan proje" ölçütünü **karşılamıyor**. Program sayfası şunu söylüyor:
"projeniz ölçütlere uymuyor ama ekosistemde önemli bir rol oynuyorsa yine başvurun ve
nedenini açıklayın." Bu yüzden argüman "büyüklük" değil **"boşluk + kanıt + bakım disiplini"**.
Aşağıdaki Codex formunda serbest metin alanı **yok** (Ad, Soyad, E-posta, GitHub kullanıcı adı,
depo URL'si, rol). Argüman bu yüzden README'nin ilk ekranında ve repo "About" alanında
görünmeli; değerlendirici oraya bakar. Serbest metin soran programlarda (Claude for OSS,
GitHub fonları, NLnet) bölüm 2 kullanılır.

## 1. Codex for OSS formu (6 alan)

| Alan | Girilecek |
| --- | --- |
| Ad / Soyad / E-posta | Kendi bilgileriniz. E-posta **ChatGPT hesabınızla** aynı olmalı |
| GitHub kullanıcı adı | `ihsansoycelik` (profil herkese açık olmalı) |
| Depo URL'si | `https://github.com/ihsansoycelik/hukuk-mcp` |
| Rol | Birincil proje yöneticisi |

Gönderim öncesi kontrol listesi (10 dk):

- [ ] GitHub profili public, profil README'si var (`ihsansoycelik/ihsansoycelik`), hukuk-mcp sabitlenmiş.
- [x] Repo "About": açıklama ve konu etiketleri zaten var; site alanı npm sayfasına ayarlandı. İsteğe bağlı: `legal-tech`, `typescript` etiketi.
- [ ] README ilk ekranda: ne yapar, `npx -y hukuk-mcp`, demo, **Codex'te kullanım** (zaten var).
- [x] ~~`OPENAI_API_KEY` sırrını tanımlayın~~ Actions kaldırıldı, bu madde geçersiz. Eski not: (2026-12-09 itibarıyla repoda hiç sır tanımlı değil; `gh secret set OPENAI_API_KEY`, anahtarı sen gir): `codex-inceleme.yml` şu an sırsız sessizce atlanıyor. Programın "Codex ile PR incelemesi" kriterini canlı kanıtlamak için en az 1 PR'ın Codex yorumu olsun.
- [ ] Başvuru sonrası bu belgenin bölüm 2'sini `docs/` altında bırakın (zaten burada).

## 2. Serbest metin (EN, ~200 kelime) — diğer programlar için

**Project.** hukuk-mcp is an offline, MIT-licensed MCP server for Turkish consumer law and
social-security (SGK) questions. A user describes a situation in plain language; the server
returns the relevant statute articles, rule-computed deadlines and monetary thresholds, the
competent forum, a step-by-step path and example court decisions, all with resolvable
citations (`m:6502/11`, `k:ygt-3hd-…`). No LLM is called at query time; the corpus (14 laws,
5,266 articles, 3,018 Court of Cassation and appeals-court decisions) ships inside the npm
package, p95 latency ≈ 22 ms.

**Why it matters.** Turkish-language legal material is scattered across government sites with
no machine-friendly access, and general LLMs routinely invent article numbers and deadlines.
hukuk-mcp turns "compile, then read" into an auditable pipeline: a `dogrula` tool checks that
every cited law and decision exists, and parameters not yet confirmed by a lawyer are labelled
`[teyit bekliyor]` instead of presented as fact.

**Maintenance.** Local corpus integrity gate before every release, benchmark and eval suites with published numbers (including weak ones:
case-law Recall@5 is 50.1%, marked experimental), ADRs for every sourcing decision.

**Use of credits.** Codex PR review on corpus/rule changes, issue triage from "wrong answer"
reports into the golden set, and release automation.

## 3. Demo senaryosu (30 sn)

Hedef: izleyici ilk 10 saniyede sorunu, 20. saniyede kaynaklı cevabı görsün. Ses yok, altyazı var.

Hazırlık: temiz terminal, 18 pt font, koyu tema, tek pencere. Kayıt: macOS `Shift+Cmd+5`
(ekstra kurulum yok). Çıktıyı `docs/demo.mp4` değil GIF/MP4 olarak sürüm sayfasına ve
tweet'e koyun; repoya büyük ikili eklemeyin.

| Sn | Ekran | Altyazı |
| --- | --- | --- |
| 0-4 | Boş Claude Code/Codex penceresi, `codex mcp add hukuk -- npx -y hukuk-mcp` ya da README'deki `claude mcp add` satırı çalışıyor | "Tek komutla kurulum, API anahtarı yok" |
| 4-10 | Soru yapıştırılır: "Bayiden aldığım sıfır arabanın şanzımanı 3 ayda 4 kez arıza yaptı, paramı geri alabilir miyim? 250.000 TL, teslim 1 Haziran 2026" | "Sıradan bir tüketici sorusu" |
| 10-20 | `hukuk_sor` çağrısı, ÖZET + KURALLAR akar: `gorevli_merci: tuketici_mahkemesi`, `arabuluculuk_dava_sarti: gerekli`, `ayip_zamanasimi: 01.06.2028` | "Süreler ve eşikler kural motoruyla hesaplanır, LLM tahmin etmez" |
| 20-26 | `derinles` ile `m:6502/11` açılır; madde metni görünür | "Her atıf tıklanabilir kaynak" |
| 26-30 | `dogrula` ile uydurma madde numarası verilir, `YOK` döner | "Uydurma atıf yakalanır. github.com/ihsansoycelik/hukuk-mcp" |

Kanıt kuralı: çıktı **gerçek** olmalı; `scripts/demo-svg.ts` zaten gerçek sunucu çıktısı
üretiyor, kayıtta aynı sorgu kullanılsın ki README'deki SVG ile birebir tutsun. 26-30. saniyedeki
`dogrula` örneğini kayıttan önce bir kez çalıştırıp çıktısını doğrulayın (bu belgede çıktıyı
çalıştırmadım).

## 4. Dizin ve katalog kayıt listesi

Durum sütunu depo içinden doğrulanabilenleri gösterir; "doğrula" olanları gönderirken
sitede kontrol edin.

| Hedef | Durum | Yapılacak |
| --- | --- | --- |
| npm | Yayında 0.2.0; `keywords`, `repository`, `homepage` yayın manifestinde (`scripts/build-npm.ts`) zaten var | Yapılacak bir şey yok |
| Resmî MCP Registry | `server.json` var, `yayin.yml` yayınlıyor | Registry'de görünürlüğü doğrulayın (`io.github.ihsansoycelik/hukuk-mcp`) |
| Glama | Sayfa var, rozet README'de | Kalite puanındaki eksikleri kapatın (açıklama, araç şeması) |
| punkpeye/awesome-mcp-servers | PR #22301 açık, kontroller geçti (`check-submission` SUCCESS), birleştirilebilir, etiketler `valid-name`, `has-glama` | Glama botu kalite puanı istedi: Glama sayfasında puanın göründüğünü doğrulayın |
| Claude Code eklenti pazarı | `marketplace.json` var | Resmî dizine ayrıca başvuru formu varsa gönderin (doğrula) |
| Smithery | Yok | Siteden ekleyin; stdio için biçim (Dockerfile / yeni TS akışı) doğrulanmadan dosya eklenmedi |
| mcp.so | Yok | Siteden "Submit" |
| PulseMCP | Yok | Siteden "Submit"; Registry'den otomatik de çekebilir (doğrula) |
| mcpservers.org | Yok | Siteden "Submit" |
| Cursor Directory / LobeHub MCP | Yok | Kaynak: kendi gönderim formları (doğrula) |
| Docker MCP Catalog | Yok | Dockerfile gerekir; HTTP modu (`--http`) var, ama önce talep olup olmadığına bakın |
| Türkçe topluluklar | Yok | Donanım Haber, r/Turkey ve r/mcp, LinkedIn hukuk-teknoloji, Webrazzi, X Türkçe dev. 1 gönderi + demo GIF |

Sıra önerisi: önce kendi deponuzun kapsamındaki eksikler (npm alanları, Smithery,
awesome PR yanıtı), sonra form gönderimleri, en son topluluk duyurusu (demo hazır olmadan
duyurmayın, ilk izlenim tek sefer).

## 5. Başvuru sonrası (2-4 hafta)

1. Her dizin kaydı bir bağlantı ve 1 kullanıcı kanalı demektir; indirme sayısını haftalık yazın.
2. 3-5 gerçek kullanıcıdan (avukat, tüketici hakem heyeti, hukuk kliniği) bir cümlelik alıntı alıp README "Kim kullanıyor" bölümüne koyun.
3. İçtihat Recall@5'i %70'e çıkarın, sonucu `KALITE.md`'ye işleyin.
4. İkinci dalga: Claude for OSS, GitHub Secure Open Source Fund, NLnet NGI Zero (bölüm 2 metni).
