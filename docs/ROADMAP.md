# Yol haritası (90 gün, kamu)

> Güncelleme: 2026-12-09. Ayrıntılı teknik planlar: `PLAN.md`, `PLAN-OSS.md`, `PLAN-GRANT.md`,
> `PLAN-TR.md`, `PLAN-BURO.md`. Bu sayfa dışarıdan bakınca okunacak özettir.

## Türkçe

### Şimdi (G0 — profesyonel yüzey)

- [x] Davranış kuralları, yönetişim, destek, funding dosyası
- [x] Grant stratejisi (`PLAN-GRANT.md`) + başvuru paketi (`BASVURU.md`)
- [ ] Criticality skoru ölçümü (`docs/evidence/`)
- [ ] `good first issue` listesinin GitHub’da açılması
- [ ] 30 sn demo kaydı (storyboard: `BASVURU.md` §3)

### Sonra (G0b / G1 — başvuru + çekim)

- Codex for OSS / Claude for OSS başvurusu (Lead onayı)
- MCP dizin kayıtları (`BASVURU.md` §4)
- Dış katkı: ara hedef ≥5 merged external PR
- npm keşif (listeler, kısa yazı); indirme şişirme yok

### Kalite (G2, PLAN-OSS ile)

- İçtihat Recall@5 ara hedef ≥ %70 (bugün %50,1 — ÖLÇÜLDÜ, KALITE.md)
- BAM hedefli korpus / bağlamsal doğruluk (PLAN-TR)
- Paket boyutu &lt; 25 MB koruması

### Bilinçli dışarıda

- Sorgu yolunda LLM
- Araç sayısını 5’in üstüne çıkarmak
- Kira / iş / ceza kapsamı (P0 yeşil olmadan)
- Star / download manipülasyonu

## English

### Now (G0)

- [x] Code of conduct, governance, support, funding stub
- [x] Grant strategy + application pack
- [ ] Criticality score under `docs/evidence/`
- [ ] Publish good-first-issue list on GitHub
- [ ] 30s demo recording (`BASVURU.md` §3)

### Next (G0b / G1)

- Apply to Codex for OSS / Claude for OSS (maintainer approval)
- MCP directory submissions
- External contributors: interim ≥5 merged PRs
- Discovery without metric gaming

### Quality (G2)

- Case-law Recall@5 interim ≥ 70% (currently 50.1%, measured)
- Contextual / BAM corpus work
- Keep packaged size under 25 MB

### Out of scope on purpose

- LLM on the query path
- Growing past five tools
- Expanding legal domains before P0 gates are green
- Inflating stars or downloads
