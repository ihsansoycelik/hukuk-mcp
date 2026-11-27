# Ölçüm sonuçları

Üretildi: 2026-11-27T12:37:01.529Z

| Ölçüm | yalın FTS | + köprü | + köprü + atıf sinyali | madde: ilk 8 (eski) | madde: + nadir | madde: + nadir + köprü | madde: + nadir + kart | madde: + nadir + köprü + kart |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Madde getirme, küme A (250 karar): Recall@5 | 4.6% | 4.6% | 4.6% | 1.5% | 4.6% | 4.6% | 4.6% | 4.6% |
| Madde getirme, küme A: Recall@10 | 6.4% | 6.4% | 6.4% | 2.1% | 6.4% | 6.1% | 6.4% | 6.1% |
| Madde getirme, küme A: MRR@10 | 0.036 | 0.036 | 0.036 | 0.016 | 0.037 | 0.038 | 0.036 | 0.037 |
| Halk dili karar arama, geliştirme (27 sorgu): Hit@5 | 59.3% | 85.2% | 85.2% | 85.2% | 85.2% | 85.2% | 85.2% | 85.2% |
| geliştirme: P@5 | 36.3% | 48.1% | 47.4% | 48.1% | 48.1% | 48.1% | 48.1% | 48.1% |
| geliştirme: MRR@10 | 0.442 | 0.640 | 0.631 | 0.640 | 0.640 | 0.640 | 0.640 | 0.640 |
| geliştirme: nDCG@10 | 0.307 | 0.470 | 0.471 | 0.470 | 0.470 | 0.470 | 0.470 | 0.470 |
| Halk dili karar arama, ayrı set 1 (20 sorgu): Hit@5 | 80.0% | 90.0% | 85.0% | 90.0% | 90.0% | 90.0% | 90.0% | 90.0% |
| ayrı set 1: P@5 | 38.0% | 41.0% | 39.0% | 41.0% | 41.0% | 41.0% | 41.0% | 41.0% |
| ayrı set 1: MRR@10 | 0.553 | 0.653 | 0.594 | 0.653 | 0.653 | 0.653 | 0.653 | 0.653 |
| ayrı set 1: nDCG@10 | 0.346 | 0.406 | 0.394 | 0.406 | 0.406 | 0.406 | 0.406 | 0.406 |
| Halk dili karar arama, ayrı set 2 (38 sorgu): Hit@5 | 55.3% | 60.5% | 63.2% | 60.5% | 60.5% | 60.5% | 60.5% | 60.5% |
| ayrı set 2: P@5 | 26.3% | 35.3% | 34.7% | 35.3% | 35.3% | 35.3% | 35.3% | 35.3% |
| ayrı set 2: MRR@10 | 0.436 | 0.522 | 0.514 | 0.522 | 0.522 | 0.522 | 0.522 | 0.522 |
| ayrı set 2: nDCG@10 | 0.260 | 0.351 | 0.353 | 0.351 | 0.351 | 0.351 | 0.351 | 0.351 |
| Ayrı setler birleşik (58 sorgu): Hit@5 | 63.8% | 70.7% | 70.7% | 70.7% | 70.7% | 70.7% | 70.7% | 70.7% |
| Gecikme `ara`: p50 | 82.0 ms | 70.8 ms | 58.9 ms | 84.0 ms | 74.3 ms | 59.3 ms | 79.1 ms | 94.4 ms |
| Gecikme `ara`: p95 | 297.4 ms | 218.8 ms | 126.6 ms | 262.7 ms | 183.1 ms | 129.8 ms | 208.0 ms | 267.0 ms |
| Gecikme madde arama: p50 | 21.0 ms | 22.7 ms | 15.4 ms | 9.6 ms | 12.5 ms | 23.7 ms | 15.9 ms | 24.3 ms |
| Gecikme madde arama: p95 | 34.0 ms | 46.9 ms | 22.5 ms | 19.1 ms | 30.6 ms | 58.8 ms | 23.4 ms | 39.8 ms |

Kapı: ayrı setler birleşik Hit@5 >= 65% (+ köprü): 70.7% PASS
