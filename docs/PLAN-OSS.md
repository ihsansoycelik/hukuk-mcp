# hukuk-mcp — açık kaynak konumlandırma ve performans planı

> Tarih: 2026-12-07. Sahibi: Lead + ürün. Bu belge `PLAN.md` / `PLAN-v0.3.md` /
> `PLAN-BURO.md` / `PLAN-TR.md` üzerine **açık kaynak keşfedilebilirlik + sorunsuz
> dağıtım** katmanını koyar. Sayılar ÖLÇÜLDÜ / BELGE / TAHMİN ile etiketlenir.
> Anthropic / OpenAI / Google maintainer kredileri ve civic hibeler:
> [`PLAN-GRANT.md`](PLAN-GRANT.md).

## 0. Tez

Rakipler (RAKİPLER.md) canlı fetch + çok araç + arama/getirme sunuyor. hukuk-mcp
**derle → oku**: 5 araç, tek çağrıda kart + kural + yol haritası, token bütçesi,
çözümlenebilir atıf, sorgu yolunda LLM yok, MIT, `npx -y`.

Büyüme ekseni “daha çok araç” değil: **ölçülmüş tek doğru cevap + kırılmayan kurulum**.

## 1. Kazanılmış / açık kapılar

| Kapı | Durum | Kanıt |
| --- | --- | --- |
| Yönlendirme / kural / atıf / bütçe | ✅ | KALITE.md, bench/report.md (ÖLÇÜLDÜ) |
| Gecikme p95 ≪ 400 ms | ✅ | ~22 ms (ÖLÇÜLDÜ, stdio) |
| As-of / mülga / SAYI_UYUSMUYOR | ✅ / ~ | PLAN-BURO A1–A2, ADR-007/008 |
| MCP annotations (`title`, readOnly…) | ✅ | `server.ts`, `gate.test.ts` (BELGE) |
| İçtihat Recall@5 ≥ %85 | ❌ | %50,1 — `ara` deneysel (KALITE, ÖLÇÜLDÜ) |
| Temyiz zinciri eşleşmesi | ~ | BAM hedefli toplama gerekli |
| **Korpus bütünlük kapısı (npm yayını)** | bu PR | boş DB yayınını keser |
| Soğuk başlangıç regresyon kapısı | bu PR | `coldStart.test.ts` (varsayılan 15 s) |
| Keşif (EN README, PAYLASIM, demo) | ✅ | README.md (TR+EN) + PAYLASIM.md; `docs/demo.svg` gerçek çıktıdan (`scripts/demo-svg.ts`) |
| Bakım ve tedarik zinciri | ✅ | yerel yayın akışı ([YAYIN.md](YAYIN.md)), SECURITY.md (Actions kaldırıldı) |

## 2. Fazlar

### Faz 0 — Yayın ve “çalışır” garantisi (bu dilim)

- [x] `korpusKontrol` (`acilis` / `fixture` / `yayin`) — `packages/mcp-server/src/korpusKontrol.ts`
- [x] CLI + `index.ts` açılışta `acilis` (isteğe bağlı `HUKUK_KORPUS_PROFIL=yayin`)
- [x] `build-npm.ts` → `yayin` tabanı (BELGE: `korpusKontrol` `TABAN.yayin` — 14 mevzuat / 5k madde / ≥200 karar / graf ≥1 satır)
- [x] Yerel kontrol: fixture golden kimlikler + boş DB smoke
- [x] Soğuk başlangıç regresyon kapısı (`packages/mcp-server/test/coldStart.test.ts`)
- [x] `docs/PAYLASIM.md` (ADR-006 referansı)
- [ ] README ölçüm tablosu script üretimi

### Faz 1 — Bağlamsal doğruluk (PLAN-TR / v0.3 ile örtüşür)

As-of, mülga, bozulmuş BAM, `dogrula` durum kodları kodda; kalan: BAM hedefli korpus
doldurma, uzman `teyit` kapanışı, paket &lt;25 MB koruması.

### Faz 2 — Korpus / Recall

Bağımsız etiketli Recall@5 ≥ %70 ara hedef → ≥ %85; SGK arama altın seti (T-505).
Embedding yalnız ADR-004/008’deki **tüm** kapılarla:
Recall@10 ≥ +5 puan (yalın FTS+köprü tabanına göre), bozulmuş BAM / yanlış daire oranı
artmaz, p95 ek maliyet &lt; 50 ms, paket &lt; 25 MB sıkıştırılmış.

### Faz 3 — Keşif döngüsü

Yanlış-yanıt issue → altın set; good-first-issue ontoloji; RAKİPLER+bench tek bakış;
30 sn demo; İngilizce özet ([README.md](../README.md#english)).

### Faz 4 — Genişleme

İş / kira / icra: ontoloji + parametre + altın set; araç sayısı 5; büro `mod=buro`
(PLAN-BURO). P0 yeşil olmadan başlanmaz (PLAN-TR).

## 3. Bilinçli dışarıda

Sorgu LLM’si; araç şişirme; AGPL kopya; ADR-001 üstü kazıma; sqlite-vec; 72 GB yerel
korpus varsayımı; ölçümsüz rakip gecikme iddiası; fixture skorunu gerçek kalite saymak;
`outputSchema` tools/list’te (token şişmesi — `gate.test.ts`).

## 4. Sıradaki işler

1. ~~Paket / DB bütünlük kapısı~~ 
2. ~~Soğuk başlangıç tavanı + PAYLASIM.md~~ 
3. ~~Grant G0 + uygulama sırası + evidence / EN README~~ ([`PLAN-GRANT.md`](PLAN-GRANT.md) §0b)
4. BAM hedefli toplama + bozma cezası doğrulama (canlı korpus)
5. Korpus büyüt + bağımsız Recall etiketi (Faz 3 kapısı)
6. Demo 30 sn kayıt (Lead) + dizin formları (`evidence/listings.md`)
7. Codex for OSS gönderimi (Lead; `evidence/applications.md`)
