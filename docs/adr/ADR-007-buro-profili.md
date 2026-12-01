# ADR-007 — Büro yanıt profili ve istemci paket round-trip

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-01
- **Karar:** Aynı 5 araçta `hukuk_sor.mod=buro|vatandas` ile render değişir; araştırma
  paketi HTTP’de sunucu oturumunda birikmez — istemci `paket_onceki` → `paket`
  round-trip eder; `dogrula(paket)` whitelist dışı `DOGRU` atıfları `PAKET_DISI` yapar;
  `dogrula.alintilar` alıntıyı L0/L1 veya madde metninde doğrular (`ICERIK_UYUSMUYOR` /
  `SAYI_UYUSMUYOR`).
- **İlgili:** ADR-003, `docs/PLAN-BURO.md`, `packages/schema`, `packages/mcp-server`

## Bağlam

Vatandaş profili sade dil + tam yol/haklar ister. Büro, kısa sorun + kural/dayanak +
kimlik listesi ister (PLAN-BURO). HTTP taşıma her POST’ta yeni bir MCP sunucusu
oluşturur (`sessionIdGenerator: undefined`); oturum içi `okunan` birikimi sunucuda
tutulamaz.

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
5. **Etiketler:** `MOD buro`, `PAKET …`, `AS_OF …` satırları ADR-003 sözlüğüne eklenir.
6. **`derinles.as_of`:** ayrı ISO alanı; `id@tarih` ekinin üstüne yazar. Değişiklikli
   maddede `as_of` yoksa cevap verilmez (`PARAMETRE_GUNCEL_DEGIL`). Korpus yalnız
   güncel metni taşır — `AS_OF` satırı eski metni uydurmaz (PLAN-BURO A1).
7. **`dogrula.alintilar`:** deterministik alt dize eşleşmesi (L0 ve L1 ayrı);
   yoksa `ICERIK_UYUSMUYOR` (PLAN-BURO B4). Alıntı/atıf sonrası iddiada süre·oran·TL
   kaynak metinde yoksa `SAYI_UYUSMUYOR` (Kore NUMBER_MISMATCH uyarlaması, TR birimler).
   Whitelist aynı `paket` ile uygulanır.

## Sonuçlar

- Testteki ayıplı-araç senaryosunda büro token’ı aynı bütçede vatandaştan kısa
  veya eşit (genel iddia değil; ÖLÇÜLDÜ: `buro.test.ts`).
- Whitelist istemci LLM talimatına bırakılmaz; sunucu `PAKET_DISI` üretir.
- Alıntı doğrulama paraphrase kabul etmez; L0/L1 / madde metni penceresiyle
  sınırlıdır; L2/L3 yoksa bunu söyler.
- Stateful HTTP / OAuth ayrı karar (PLAN-BURO Faz D); bu ADR zorunlu kılmaz.
