# OpenSSF Criticality Score — ölçüm notu

Tarih: 2026-12-09.

## Yöntem (BELGE)

Resmî araç: [ossf/criticality_score](https://github.com/ossf/criticality_score).
Örnek:

```bash
# GitHub token gerekir (genel okuma). Çıktıyı bu klasöre yazın; token commit edilmez.
pipx run criticality-score --repo ihsansoycelik/hukuk-mcp > docs/evidence/criticality-2026-12.txt
```

Anthropic eşiği: Criticality **≥ 0.4** (BELGE: Claude for Open Source sayfası).

## Bu koşuda neden skor yok

2026-12-09: Python `criticality-score==1.0.8` PyGithub 2.x ile çöküyor (`criticality-2026-12.txt`).
Skor uydurulmadı. Lead Go binary ile yeniden koşmalı.
Genç repo + 0 bağımlı + 0 dış katkı ile skorun 0.4 altında olması beklenir (TAHMİN).
