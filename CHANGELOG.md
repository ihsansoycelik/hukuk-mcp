# Değişiklik günlüğü

Bu dosya [Keep a Changelog](https://keepachangelog.com/tr-TR/1.1.0/) biçimini ve
[anlamsal sürümlemeyi](https://semver.org/lang/tr/) izler. Her sürüm npm'de, MCP Registry'de ve
[Sürümler](https://github.com/ihsansoycelik/hukuk-mcp/releases) sayfasında aynı numarayı taşır.
Korpus tarihi her sürümün notunda yazar.

## [Yayımlanmamış]

### Eklendi

- Büro modu: `hukuk_sor` için `mod=buro`; okunan atıfları taşıyan paket, `dogrula` ile paket dışı
  atıf (`PAKET_DISI`) ve alıntı doğrulaması.
- Tarihe göre okuma: `derinles` için `as_of` ya da `m:6502/12@2026-01-01` biçimi. Değişiklik görmüş
  maddede tarih verilmezse sunucu hangi sürümün istendiğini sorar.
- `dogrula`: karar künyesindeki sayı uyuşmazlığı (`SAYI_UYUSMUYOR`), BAM künyesi ve otorite satırı.
- Türk hukuku bağlam kapısı: bozulmuş BAM kararları, GSS ve halk dili köprüleri.
- Karar-madde atıf grafiğinde ilk derece kararı bağlantısı.
- Korpus bütünlük kapısı: boş ya da eksik korpusla sunucu açılmaz, npm paketi derlenmez.
- Soğuk başlangıç regresyon testi.
- Bakım otomasyonu: her gün Resmî Gazete taraması ve korpus yaşı denetimi (issue açar), Codex ile
  PR incelemesi, OpenSSF Scorecard, Dependabot.
- Yayın otomasyonu: GitHub sürümünden npm (provenance ile), `.mcpb` ve MCP Registry yayını
  ([docs/YAYIN.md](docs/YAYIN.md)).
- [SECURITY.md](SECURITY.md): güvenlik açığı bildirme yolu.

### Değişti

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
