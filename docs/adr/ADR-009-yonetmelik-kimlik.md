# ADR-009 — Yönetmelik kimliği (`y:`) ve korpus tabanı

- **Durum:** Kabul edildi (iskelet); korpus doldurma açık
- **Tarih:** 2026-12-11
- **Karar:** Yönetmelik maddeleri `y:<slug>/<madde_no>` kimliği taşır. Sorgu yolu
  biçimi tanır; satır yoksa uydurmaz (`KAPSAM` / `KIMLIK_COZULEMEDI`). İlk adaylar:
  Mesafeli Sözleşmeler Yönetmeliği, tüketici kredisi yönetmeliği.
- **İlgili:** ADR-001, PLAN-GRANT Faz 3, `packages/schema` `ID_PATTERNS.yonetmelik`

## Bağlam

Kanun maddeleri `m:6502/11` ile çözülür. Yönetmelikler kartlarda ve kural
yorumlarında dayanak olarak geçerken korpusta yoktu; sunucu bunları `[+N ikincil
mevzuat]` diye sayıyordu. Grant Faz 3 `y:` tabanı ister.

## Karar

1. **Kimlik:** `y:mesafeli-sozlesmeler/7` gibi slug + madde no. Slug sabit listede
   (mevzuat No / RG bağlantısı `parametreler.ts` `RG.*` ve ileride `mevzuat` tablosu).
2. **As-of:** Kanun maddeleriyle aynı; değişiklik görmüş yönetmelik maddesinde
   `as_of` yoksa metin dönülmez (AGENTS.md §1.5).
3. **Toplama:** `pipeline/collect/laws.py` genişlemesi (`MevzuatTur=7` vb.) ADR-001
   tavanına uyarak; bu ADR iskeleti satır olmadan da geçerlidir.
4. **Parametre:** `cayma_suresi.sure_gun` `kaynak_url` = Mesafeli Sözleşmeler
   Yönetmeliği; dayanak kimlikleri kuralda `m:6502/48@…` kalır (vatandaşa kanun
   atfı).

## Sonuçlar

- `dogrula(y:…)` → `KAPSAM` (taban yokken); taban gelince `DOGRU`/`YOK`.
- `derinles(y:…)` → açık hata; sessiz L1 yok.
- Schema `DogrulaCikti.atiflar[].tur` değerine `yonetmelik` eklendi.
