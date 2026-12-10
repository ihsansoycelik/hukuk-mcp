# OpenSSF Criticality Score — ölçüm notu

Tarih: 2026-12-09.

## Yöntem (BELGE)

Tercih edilen araç: Go binary —
[ossf/criticality_score kurulum](https://github.com/ossf/criticality_score#installation).

```bash
# Token commit edilmez. stderr de dosyaya yazılsın (2>&1).
# Go CLI: repo URL konumsal argüman (--repo değil).
# -depsdev-disable: GCP/ADC (deps.dev bağımlı sayısı) olmadan koş;
# skor bağımlı-sayısı sinyalini içermez — çıktıya bunu not edin.
export GITHUB_AUTH_TOKEN="$(gh auth token)"   # veya PAT; echo / commit yok
criticality_score \
  -depsdev-disable \
  https://github.com/ihsansoycelik/hukuk-mcp \
  > docs/evidence/criticality-YYYY-MM.txt 2>&1
```

**Kullanmayın (kırık):** Python `criticality-score==1.0.8` — 2026-12-09 koşusunda
`AttributeError: 'RateLimitOverview' object has no attribute 'core'` (ÖLÇÜLDÜ, araç stderr).
PyGithub 2.11.0 ile birlikte kuruldu (`pip show PyGithub`); kök neden olarak 2.x API
uyumsuzluğu **TAHMİN** (tam traceback: `criticality-2026-12.txt`).

Anthropic eşiği: Criticality **≥ 0.4**
(BELGE: [Claude for Open Source](https://claude.com/contact-sales/claude-for-oss)).

## Bu koşuda neden skor yok

Go binary bu ortamda yoktu; Python yolu çöktü. Skor uydurulmadı.
Genç repo + 0 bağımlı + 0 dış katkı ile skorun 0.4 altında olması beklenir (TAHMİN).
