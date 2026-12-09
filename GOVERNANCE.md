# Yönetişim

## Rol

| Rol | Kim | Yetki |
| --- | --- | --- |
| Lead maintainer | [@ihsansoycelik](https://github.com/ihsansoycelik) | Birleştirme, sürüm, ADR, kapsam, yayın |
| Katkıda bulunan | herkes (PR / issue) | Öneri; birleştirme yok |

Şimdilik tek maintainer modeli. İkinci bir triage / inceleme rolü, düzenli dış katkı
(PLAN-GRANT G1: ≥5 merged external PR) geldikten sonra bu belgede tanımlanır.

## Karar alma

- **Davranış ve ürün sözleşmesi** kod + ADR + `AGENTS.md` değişmezlerinde yaşar.
- Mimariyi değiştiren her PR bir ADR ekler veya günceller (`docs/adr/`).
- Anlaşmazlıkta Lead son sözü söyler; gerekçe PR veya issue’da yazılır.
- Hukuki parametre (`[teyit bekliyor]`) “onaylı” yapılamaz; uzman teyidi gerekir.

## Issue ve PR yanıtı

- Hedef: ilk yanıt **72 saat** içinde (TAHMİN-SLA, ölçülünce güncellenir).
- `yanlış veya eksik yanıt` şablonlu issue’lar kalite kapısına girer; uydurma düzeltme yok.
- Bot / otomatik PR’lar insan incelemesi olmadan birleştirilmez.

## Sürüm

Yayın süreci: [`docs/YAYIN.md`](docs/YAYIN.md). Semver + `CHANGELOG.md` zorunlu.
npm paketi yerelde derlenir; sorgu yolunda LLM yoktur ve olmayacaktır.

## Davranış

[`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md). İhlal bildirimi: CoC **Bildirim** bölümündeki
özel kanal (profil e-postası); herkese açık issue değil.

## Değişiklik

Bu dosya Lead tarafından güncellenir. Rol ekleme / çıkarma burada kayda geçer.
