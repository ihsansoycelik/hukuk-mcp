# Değişiklik günlüğü

Bu dosya [Keep a Changelog](https://keepachangelog.com/tr-TR/1.1.0/) biçimini ve
[anlamsal sürümlemeyi](https://semver.org/lang/tr/) izler. Her sürüm npm'de, MCP Registry'de ve
[Sürümler](https://github.com/ihsansoycelik/hukuk-mcp/releases) sayfasında aynı numarayı taşır.
Korpus tarihi her sürümün notunda yazar.

## [Yayımlanmamış]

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

## [0.2.0] - 2026-11-26

İlk herkese açık sürüm.

- Beş araç: `hukuk_sor`, `derinles`, `ara`, `hesapla`, `dogrula`.
- Tüketici hukuku (6502 ve bağlantılı hükümler) ve sosyal güvenlik (5510, 4447) kapsamı.
- Pakete gömülü korpus: 14 kanun, 5.266 madde, 3.018 Yargıtay ve BAM kararı.
- npm (`npx -y hukuk-mcp`), Claude Desktop için `.mcpb`, Claude Code eklentisi, MCP Registry kaydı.

[Yayımlanmamış]: https://github.com/ihsansoycelik/hukuk-mcp/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/ihsansoycelik/hukuk-mcp/releases/tag/v0.2.0
