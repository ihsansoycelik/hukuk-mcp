# Kalite özeti — 2026-12 (başvuru eki)

Kaynak: [`KALITE.md`](../KALITE.md), [`bench/report.md`](../../bench/report.md).
Ölçüm etiketi: **ÖLÇÜLDÜ** (aksi belirtilmedikçe). Korpus anlık görüntüsü KALITE’deki
`v20261022…` satırıyla aynı kapı tablosudur; README’deki 3.018 kararlık genişleme notu
ayrı ölçüm turu ister.

| Kapı | Hedef | Ölçülen | Durum |
| --- | --- | --- | --- |
| Yönlendirme top-1 | ≥ %85 | %97,4 (152/156) | ✅ |
| Yönlendirme top-3 | ≥ %97 | %99,4 (155/156) | ✅ |
| Alan dışı tuzak | tümü belirsiz | 26/26 | ✅ |
| Kural testleri | %100 | %100 | ✅ |
| Atıf çözümlenebilirliği | %100 | 64/64 (bench) | ✅ |
| Token bütçesi | 21/21 | 21/21 | ✅ |
| Gecikme p95 | < 400 ms | 21,6 ms | ✅ |
| **İçtihat Recall@5** | **≥ %85** | **%50,1** | ❌ |

## Recall gap (dürüst)

Tek düşen kapı: içtihat Recall@5. `ara` aracı **deneysel** sayılır. Kapanış planı:

1. `arguman` tablosunu doldur; BAM künye eşlemesini tamamla.
2. L2 (kısa olgu özeti) yalnız indekslemede; sorgu yolunda LLM yok.
3. Etiket hatalarını bench’te listele → her düzeltme bir test satırı.
4. Bağımsız (mekanik olmayan) altın etiket; ara hedef Recall@5 ≥ %70, kapı ≥ %85.

Ayrıntılı teşhis: [`KALITE.md`](../KALITE.md) § “Neden Recall@5 düşük”.
Bench token/gecikme: [`bench/report.md`](../../bench/report.md).
