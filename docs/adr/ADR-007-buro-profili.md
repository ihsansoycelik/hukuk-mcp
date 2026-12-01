# ADR-007 — Büro yanıt profili ve istemci paket round-trip

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-01
- **Karar:** Aynı 5 araçta `hukuk_sor.mod=buro|vatandas` ile render değişir; araştırma
  paketi HTTP’de sunucu oturumunda birikmez — istemci `paket_onceki` → `paket`
  round-trip eder; `dogrula(paket)` whitelist dışı `DOGRU` atıfları `PAKET_DISI` yapar;
  `dogrula.alintilar` alıntıyı L0/L1 veya madde metninde doğrular (`ICERIK_UYUSMUYOR`).
- **İlgili:** ADR-003, `docs/PLAN-BURO.md`, `packages/schema`, `packages/mcp-server`

## Bağlam

Vatandaş profili sade dil + tam yol/haklar ister. Büro, kısa sorun + kural/dayanak +
kimlik listesi ister (PLAN-BURO). HTTP taşıma her POST’ta yeni süreç açar
(`sessionIdGenerator: undefined`); oturum içi `okunan` birikimi sunucuda tutulamaz.

## Karar

1. **`mod` alanı** (varsayılan `vatandas`): büroda ÖZET/HAKLAR/YOL ilk satıra iner;
   KURALLAR ve DERINLES öne çıkar; araç sayısı artmaz.
2. **Bütçe:** şema varsayılanı her iki profilde 1500 kalır; büro 2000 isterse çağıran
   `butce: 2000` verir (sessiz bütçe artışı yok — test edilebilirlik).
3. **Paket:** `okunan[]` = `derinles` ile açılanlar; `aday[]` = `ara` / `hukuk_sor`
   adayları. Kaynak doğruluk istemci paketindedir. Girdi tarafında paket bir **JSON
   string** (`paket_onceki` / `dogrula.paket`) — iç içe nesne tools/list’te 4 kez
   ödenmesin diye; çıktı `structuredContent.paket` nesne kalır.
4. **`dogrula`:** `paket.okunan` verilirse korpusta var ama listede yok → `PAKET_DISI`.
   Paket yoksa yalnız korpus denetimi + “whitelist yok” notu.
5. **Etiketler:** `MOD buro`, `PAKET …` satırları ADR-003 sözlüğüne eklenir.
6. **Alıntı (B4):** `dogrula.alintilar[{kimlik,cumle}]` madde metni / karar L0–L1
   penceresinde deterministik substring arar; uyuşmazsa `ICERIK_UYUSMUYOR`.
   Whitelist yine `paket.okunan` üzerinden yalnız `DOGRU`’yu `PAKET_DISI` yapar.
7. **`derinles.as_of`:** isteğe bağlı ISO tarih; `id@tarih` ile aynı. Eski metin
   korpusta yoksa güncel metin + açık `DİKKAT` (uydurma yok).

## Sonuçlar

- Büro token’ı aynı bütçede vatandaştan kısa veya eşit (ölçülür).
- Whitelist istemci LLM talimatına bırakılmaz; sunucu `PAKET_DISI` üretir.
- Alıntı doğrulama paraphrase kabul etmez; yanlış negatif paraphrase’te beklenir.
- Stateful HTTP / OAuth ayrı karar (PLAN-BURO Faz D); bu ADR zorunlu kılmaz.
