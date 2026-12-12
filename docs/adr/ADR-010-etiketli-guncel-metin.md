# ADR-010 — as_of verilmediğinde etiketli güncel metin

- **Durum:** Kabul edildi (2026-12-12)
- **Karar:** `derinles`, değişiklik görmüş bir madde için `as_of` verilmediğinde hata yerine güncel metni
  `GÜNCEL METİN (as_of verilmedi; <id> değişiklik görmüş, olay tarihi eskiyse as_of ile sürüm iste)` satırıyla döner.
- **İlgili:** AGENTS.md §1.5, ADR-009 (madde 2)

## Bağlam

A/B testlerinde (aynı model, araçlı ve araçsız kol) `derinles` değişmiş maddelerde `PARAMETRE_GUNCEL_DEGIL`
hatası veriyordu. Model hatadan sonra metni hafızadan yazıyordu; bu, hatanın korumak istediği şeyin tersiydi.

## Karar

Metin sessiz verilmez: etiket ilk satırdadır ve olay tarihi eskiyse `as_of` ister. §1.5'in amacı (eski olaya güncel
metni gizlice uygulamamak) etiketle korunur. Kural parametreleri (`hesapla`) etkilenmez: tarihli `kural_parametre`
satırı yoksa hata vermeye devam eder.

## Aynı turdaki diğer değişiklikler

- Geçici/ek madde kimlikleri (`m:5510/gecici-31`) `ID_PATTERNS.madde` ile tanınır (260 madde açılamıyordu).
- `hukuk_sor` 400 karakterden uzun anlatımı reddetmez, keser; düşük güvenli eşleşmede etiketli içerik döner.
- `hesapla` kural adını normalize eder, yaygın girdi adlarını eşler, tarih sırasını doğrular.
- `derinles` serbest madde atfını (`6502/11`) çözer; hata mesajları biçim örneği verir.
- `eval/ab`: A/B ölçüm düzeneği ve sağlamlık testi (`fuzz.ts`); tsconfig dışında tutulur.
