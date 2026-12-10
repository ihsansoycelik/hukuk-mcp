# Yol haritası (90 gün, kamu)

> Güncelleme: 2026-12-10. Ayrıntılı teknik planlar: `PLAN.md`, `PLAN-OSS.md`, `PLAN-GRANT.md`,
> `PLAN-TR.md`, `PLAN-BURO.md`. Bu sayfa dışarıdan bakınca okunacak özettir.

## Türkçe

### Şimdi (G0 — profesyonel yüzey)

- [x] Davranış kuralları, yönetişim, destek, funding dosyası
- [x] Grant stratejisi (`PLAN-GRANT.md`) + başvuru paketi (`BASVURU.md`)
- [x] Ontoloji örnek cümle genişletmesi (GFI 1–3)
- [~] Criticality: yöntem + başarısız Python koşusu kaydı; Go skoru bekleniyor
- [~] GFI listesi: 5/10 madde repoda kapatıldı; kalanlar GitHub’da açılacak
- [ ] 30 sn demo kaydı (storyboard: `BASVURU.md` §3)

### Sonra (G0b / G1 — başvuru + çekim)

- Codex for OSS / Claude for OSS — Lead checklist: [`evidence/G0b-checklist.md`](evidence/G0b-checklist.md)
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
- [x] Ontology example expansions (GFI 1–3)
- [~] Criticality: method documented; Go score still pending
- [~] GFI list: 5/10 done in-repo; rest to open on GitHub
- [ ] 30s demo recording (`BASVURU.md` §3)

### Next (G0b / G1)

- Apply to Codex for OSS / Claude for OSS (lead checklist: [`evidence/G0b-checklist.md`](evidence/G0b-checklist.md))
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
