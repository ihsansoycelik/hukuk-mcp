# Değişiklik günlüğü

Bu dosya [Keep a Changelog](https://keepachangelog.com/tr-TR/1.1.0/) biçimini ve
[anlamsal sürümlemeyi](https://semver.org/lang/tr/) izler. Her sürüm npm'de, MCP Registry'de ve
[Sürümler](https://github.com/ihsansoycelik/hukuk-mcp/releases) sayfasında aynı numarayı taşır.
Korpus tarihi her sürümün notunda yazar.

## [Yayımlanmamış]

## [0.3.0] - 2026-12-14

### Düzeltildi
- Geçici ve ek madde kimlikleri (m:5510/gecici-31) derinles ile açılamıyordu (260 madde). Kimlik deseni düzeltildi.
- hukuk_sor 400 karakterden uzun anlatımı reddediyordu; artık kesip işler. Düşük güvenli eşleşmede boş menü yerine etiketli içerik döner.
- hesapla: kural adı normalize edilir, yaygın girdi adları eşlenir, yanlış kuralda en yakın kural ve örnek girdi önerilir, tarih sırası doğrulanır.
- derinles: serbest madde atfı (6502/11) çözülür; as_of verilmeyen değişmiş maddede hata yerine etiketli güncel metin döner (ADR-010). ara: madde satırı soruyla eşleşen bölümü gösterir.
- Araç açıklamaları ve TALİMAT: süre, tutar, merci ve künyenin hafızadan verilmemesini açıkça ister. Hakem heyeti düğümüne tetikleyici eklendi.

### Ölçüm
- eval/ab: aynı model, araçlı ve araçsız kol karşılaştırması; sağlamlık testi (fuzz.ts, LLM kullanmaz). 3 taze sette gerçek doğruluğu artırdı (ayrıntı ADR-010 ve eval/ab/sets).

### Eklendi

- `derinles(y:…, as_of)`: yönetmelik maddesindeki `RG-gün/ay/yıl-sayı` işaretlerinden "bu tarihten sonra N değişiklik yapılmış: tarih (RG sayı)" satırı eklenir; işaret yoksa geçmişin belirsiz olduğu söylenir.
- Yönetmelik tabanı (`y:`, ADR-009): 14 tüketici yönetmeliği, 313 madde (Mesafeli Sözleşmeler, Tüketici Kredisi, Paket Tur, Abonelik, Devre Tatil, Garanti Belgesi, Haksız Şartlar ve diğerleri). `dogrula` ve `derinles` `y:<slug>/<no>` kimliklerini çözer; değişiklik işaretli madde `as_of` olmadan açılmaz, sürüm geçmişi yoktur ve bu açıkça söylenir. Madde aramasında yönetmelik maddeleri de çıkar. Korpus 5.579 madde.

### Değişti

- Bağımsız halk dili seti (holdout4, 54 sorgu; aksansız yazım, anahtar kelime, soru ve anlatı kalıpları) eklendi.
  Köprü tablosuna bakmadan yazıldığı için ilk ölçüm kendi yazdığım setlerden daha düşüktü: Hit@5 %76,9
  (holdout3'te %90,2). Beş yeni köprü satırıyla %82,7; bu rakam ayarlanmıştır. Diğer setler değişmedi.
- Halk dili → mahkeme dili köprüsü (`esanlam.ts`) 21 yeni satırla genişletildi: ürün ve hizmet türleri,
  para iadesi kalıpları, kapıdan ve telefonla satış, sayaç tutanağı, araç ayıbı, gizli ayıp.
  Halk dili karar aramada Hit@5, dondurulmuş yeni ayrı sette (holdout3, 41 sorgu) %70,7 → %90,2;
  holdout2'de %60,5 → %76,3 (holdout2 sonradan incelendi, ikinci geliştirme seti sayılır).
  Geliştirme ve holdout1 isabetleri aynı kaldı, P@5 1 ile 2 puan düştü.

### Eklendi

- `eval/golden/search-lay-holdout3.jsonl`: 41 halk dili sorgu, köprü genişletilmeden önce yazıldı ve donduruldu.

## [0.3.0] - 2026-12-11

### Eklendi

- ADR-009: yönetmelik kimliği `y:<slug>/<madde>`; `dogrula`/`derinles` biçimi tanır,
  korpus yokken uydurmaz.
- `data/build/dugum-override.json` + pipeline triage override.
- Keşif stub’ları: `Dockerfile`, `smithery.yaml`, `docs/evidence/listing-forms.md`.
- Klinik katkı çağrısı taslağı, `teyit-bekleyenler.md`, `scripts/bump-version.ts`,
  `.all-contributorsrc`.
- Grant uygulama sırası (`PLAN-GRANT` §0b): Codex → keşif → kalite → dış katkı kapıları;
  `docs/evidence/applications.md`, `listings.md`, `kalite-ozet-2026-12.md`.
- Kod bilmeden katkı yolu: `data/ornekler/` (tek satır vatandaş sorusu).
- 15 good-first-issue taslağı; README EN-öncelikli ilk ekran + no-LLM rozeti;
  all-contributors iskeleti.

### Değişti

- `t/ayipli-mal/konut` tetikleyicilerinden genel `sözleşme` çıkarıldı (Recall kirliliği;
  routing testi).
- `cayma_suresi.sure_gun` `kaynak_url` → Mesafeli Sözleşmeler Yönetmeliği.
- Büro modu: `hukuk_sor` için `mod=buro`; okunan atıfları taşıyan paket, `dogrula` ile paket dışı
  atıf (`PAKET_DISI`) ve alıntı doğrulaması.
- Tarihe göre okuma: `derinles` için `as_of` ya da `m:6502/12@2026-01-01` biçimi. Değişiklik görmüş
  maddede tarih verilmezse sunucu hangi sürümün istendiğini sorar.
- `dogrula`: karar künyesindeki sayı uyuşmazlığı (`SAYI_UYUSMUYOR`), BAM künyesi ve otorite satırı.
- Türk hukuku bağlam kapısı: bozulmuş BAM kararları, GSS ve halk dili köprüleri.
- Karar-madde atıf grafiğinde ilk derece kararı bağlantısı.
- Korpus bütünlük kapısı: boş ya da eksik korpusla sunucu açılmaz, npm paketi derlenmez.
- Soğuk başlangıç regresyon testi.
- Yerel yayın akışı ([docs/YAYIN.md](docs/YAYIN.md)). GitHub Actions kullanılmıyor.
- [SECURITY.md](SECURITY.md): güvenlik açığı bildirme yolu.

### Değişti

- README tek dosyada Türkçe ve İngilizce; başlık ve açıklamalar "Turkish law MCP" aramalarına göre
  düzenlendi, npm ve `.mcpb` anahtar kelimeleri genişletildi. `README.en.md` kaldırıldı.
- Yönlendirme eşiği tek kaynakta; kart bölümleri sadeleşti.

### Düzeltildi

- Resmî Gazete izleyicisi yalnız fihrist kayıtlarına bakar ve kanunu adıyla da tanır. Önceki
  sürüm sayfadaki yıl seçicisi yüzünden her gün 2004 (İİK) eşleşmesi veriyordu.

### MCP yüzeyi
- Her araçta `title` ve `annotations` (`readOnlyHint`, `idempotentHint`, `destructiveHint: false`,
  `openWorldHint: false`). Araç sırası sabit.
- `hukuk_sor`, `hesapla` ve `dogrula` metnin yanında `structuredContent` döner. JSON Schema'lar
  `sema://cikti` kaynağındadır; `tools/list` token bütçesi için `outputSchema` taşımaz.
- `ara` yanıtına `STRATEJİ` satırı (hangi genişletme adımıyla bulundu), sonuç yoksa denenen adımlar
  ve sonraki öneri. `hukuk_sor` başlığında `NEDEN tetik` gerekçesi.

### Zaman ve atıf
- Madde değişiklik tarihleri (`Değişik`, `Ek`, `Mülga`, `İptal`). `derinles` son değişikliği gösterir;
  değişmiş bir madde `as_of` ya da `id@YYYY-MM-DD` olmadan açılmaz (`PARAMETRE_GUNCEL_DEGIL`).
- `hesapla` olaydan sonra değişmiş dayanak madde için uyarı verir.
- Karar → madde atıf grafiği: `derinles` bir maddeye en çok dayanan kararları listeler.
- Temyiz zinciri: BAM kararına bağlantılı Yargıtay incelemesi (bozma, onama) eklenir.
- Mülga kanun tablosu: `dogrula` 818, 4077, 1086, 743, 506, 1479, 5434, 6762, 765 sayılı kanunlara
  atıfı `MÜLGA KANUN` olarak işaretler ve yerini alan kanunu söyler. Madde karşılığı verilmez.

### Büro profili
- `hukuk_sor.mod=buro`: kısa sorun, kural ve dayanak, kimlik listesi.
- `paket_onceki` / `paket` ile istemci taraflı araştırma paketi; `dogrula` paket dışı atıfı
  `PAKET_DISI` yapar, `alintilar` ile alıntı ve sayı doğrular (`ICERIK_UYUSMUYOR`, `SAYI_UYUSMUYOR`).

### Ölçüm ve veri
- `pnpm eval` yönlendirme, arama ve atıf bütünlüğü kapılarını tek komutla ve varyant tablosuyla basar.
- Türk hukuku bağlam kapısı (bozma, GSS, köprü, Resmî Gazete). ADR-007 ve ADR-008.

### Bilinen sınırlar
- İçtihat arama Recall@5 hedefin altında; ölçüm yöntemi ve nedenler `docs/KALITE.md` içinde.
- Korpus yalnız güncel metni taşır; eski madde metni yoktur.

## [0.2.0] - 2026-11-26

İlk herkese açık sürüm.

- Beş araç: `hukuk_sor`, `derinles`, `ara`, `hesapla`, `dogrula`.
- Tüketici hukuku (6502 ve bağlantılı hükümler) ve sosyal güvenlik (5510, 4447) kapsamı.
- Pakete gömülü korpus: 14 kanun, 5.266 madde, 3.018 Yargıtay ve BAM kararı.
- npm (`npx -y hukuk-mcp`), Claude Desktop için `.mcpb`, Claude Code eklentisi, MCP Registry kaydı.

[Yayımlanmamış]: https://github.com/ihsansoycelik/hukuk-mcp/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/ihsansoycelik/hukuk-mcp/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/ihsansoycelik/hukuk-mcp/releases/tag/v0.2.0
