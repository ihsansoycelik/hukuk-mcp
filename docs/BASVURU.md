# Başvuru paketi: Codex for OSS ve benzeri programlar

> Tarih: 2026-12-11. Sayılar ÖLÇÜLDÜ (npm API, `git log`, `gh`) ya da BELGE etiketlidir.
> Bu belge pazarlama metni değil, başvuruda kullanılacak kanıt ve metin kaynağıdır.
> Çoklu program stratejisi ve **uygulama sırası**:
> [`PLAN-GRANT.md`](PLAN-GRANT.md) §0b. Kopyala-yapıştır EN anlatı:
> [`GRANT-NARRATIVE.md`](GRANT-NARRATIVE.md). Metrik anlık görüntüsü:
> [`evidence/metrics-2026-12.md`](evidence/metrics-2026-12.md).
> Gönderim günlüğü: [`evidence/applications.md`](evidence/applications.md).

## 0. Durum (dürüst özet)

| Gösterge | Değer | Kaynak |
| --- | --- | --- |
| Proje yaşı | ~15 gün (ilk commit 2026-11-26) | `git log` |
| npm indirme (30 gün) | 560 | npm API (2026-12-11) |
| Yıldız / fork | 0 / 0 | `gh repo view` |
| Sürüm | 0.2.0 (npm, MCP Registry `server.json`) | `npm view` |
| Tedarik zinciri | SECURITY.md, lockfile; yayın yerelde (Actions yok) | `SECURITY.md`, `YAYIN.md` |
| Kalite | Rota/kural/atıf/bütçe/p95 ✅; içtihat Recall@5 %50,1 ❌ | `KALITE.md`, `evidence/kalite-ozet-2026-12.md` |

Sonuç: "yaygın kullanılan proje" ölçütünü **karşılamıyor**. Program sayfası şunu söylüyor:
"projeniz ölçütlere uymuyor ama ekosistemde önemli bir rol oynuyorsa yine başvurun ve
nedenini açıklayın." Argüman "büyüklük" değil **"boşluk + kanıt + bakım disiplini"**.
Codex formunda serbest metin alanı **yok**. Argüman README'nin **ilk (EN) ekranında** ve
repo About alanında görünmeli. Serbest metin soran programlarda bölüm 2 /
`GRANT-NARRATIVE.md` kullanılır.

## 1. Codex for OSS formu (6 alan)

| Alan | Girilecek |
| --- | --- |
| Ad / Soyad / E-posta | Kendi bilgileriniz. E-posta **ChatGPT hesabınızla** aynı olmalı |
| GitHub kullanıcı adı | `ihsansoycelik` (profil herkese açık olmalı) |
| Depo URL'si | `https://github.com/ihsansoycelik/hukuk-mcp` |
| Rol | primary maintainer (birincil proje yöneticisi) |

Gönderim öncesi kontrol listesi:

- [ ] GitHub profili public; profil README'sinde hukuk-mcp sabitlenmiş (`ihsansoycelik/ihsansoycelik`).
- [x] Repo About: açıklama + homepage npm. Topics: mcp, model-context-protocol, legal-tech, … İsteğe bağlı ek: `turkish`, `law`, `typescript`.
- [x] README ilk ekran EN: ne yapar, 3 satır kurulum, demo SVG, **no LLM on query path** rozeti.
- [x] `docs/evidence/`: metrik, kalite özeti (Recall gap açık), listings, applications iskeleti.
- [x] Actions / secret iddiası yok (yerel yayın; `YAYIN.md`).
- [ ] Form gönderildi → tarihi [`evidence/applications.md`](evidence/applications.md) yaz.

## 2. Serbest metin (EN) — diğer programlar için

**Canonical metin:** [`GRANT-NARRATIVE.md`](GRANT-NARRATIVE.md). Bu bölümde ikinci bir
İngilizce blok tutulmaz.

Kısa omurga (plan taslağıyla uyumlu):

> hukuk-mcp is an MIT-licensed MCP server that answers Turkish consumer and social security
> law questions with resolvable citations to statutes and court decisions. It never calls an
> LLM on the query path, runs offline, and sends no telemetry. It brings verifiable Turkish
> law into Claude, Codex, Cursor and VS Code with one `npx` command, where general models are
> weakest. Quality is measured in a public bench: 97% routing accuracy, 22 ms p95.

## 3. Demo senaryosu (30 sn)

Hedef: izleyici ilk 10 saniyede sorunu, 20. saniyede kaynaklı cevabı görsün. Ses yok, altyazı var.

Hazırlık: temiz terminal, 18 pt font, koyu tema, tek pencere. Kayıt: macOS `Shift+Cmd+5`
(ekstra kurulum yok). Çıktıyı `docs/demo.mp4` değil GIF/MP4 olarak sürüm sayfasına ve
tweet'e koyun; repoya büyük ikili eklemeyin.

| Sn | Ekran | Altyazı |
| --- | --- | --- |
| 0-4 | `claude mcp add hukuk -- npx -y hukuk-mcp` veya Codex toml | "Tek komutla kurulum, API anahtarı yok" |
| 4-10 | Soru: "Bayiden aldığım sıfır arabanın şanzımanı 3 ayda 4 kez arıza yaptı…" | "Sıradan bir tüketici sorusu" |
| 10-20 | `hukuk_sor` → ÖZET + KURALLAR (merci, arabuluculuk, zamanaşımı) | "Süreler kural motoruyla; LLM tahmin etmez" |
| 20-26 | `derinles` `m:6502/11` | "Her atıf tıklanabilir kaynak" |
| 26-30 | `dogrula` uydurma madde → `YOK` | "Uydurma atıf yakalanır" |

Kanıt: `scripts/demo-svg.ts` ile aynı sorgu. Durum: storyboard hazır; **kayıt Lead**.

## 4. Dizin ve katalog

Canlı tablo: [`evidence/listings.md`](evidence/listings.md). Özet:

| Hedef | Durum |
| --- | --- |
| npm 0.2.0 | ✅ |
| MCP Registry / Glama | ✅ / doğrula |
| awesome-mcp-servers #22301 | açık |
| Smithery, mcp.so, PulseMCP, Docker Catalog | gönderilmedi |

## 5. Başvuru sonrası (2-4 hafta)

1. Her dizin kaydı → `listings.md` URL; npm haftalık `metrics-YYYY-MM.md`.
2. 3–5 kullanıcı cümlesi (izinli) → README (kişisel veri yok).
3. Recall@5 ara hedef %70 → `KALITE.md` + `kalite-ozet-*.md`.
4. İkinci dalga: Claude for OSS takdir, GH Secure Fund, NLnet (sahip kararı).
