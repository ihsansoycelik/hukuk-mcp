# Topluluk paylaşım taslakları (gönderim = sahip)

Spam yok: kanal başına **tek** paylaşım. Demo GIF yoksa görsel olarak `docs/demo.svg`
veya Glama kartı.

## Show HN (EN)

**Show HN: hukuk-mcp – offline Turkish law MCP, no LLM on the query path**

Answers Turkish consumer/SGK questions with resolvable citations (`m:6502/11`).
Runs offline via `npx -y hukuk-mcp`. Public bench: ~97% routing, ~22 ms p95;
case-law Recall@5 still 50% (we say so).

https://github.com/ihsansoycelik/hukuk-mcp

## LinkedIn / X (TR, kısa)

Türk tüketici + SGK için MCP sunucusu: tek komut (`npx -y hukuk-mcp`), sorgu
yolunda LLM yok, her cümlede çözülebilir atıf. Claude / Cursor / Codex.

Repo: github.com/ihsansoycelik/hukuk-mcp

## r/mcp (EN)

Offline MCP for Turkish consumer law & social security. Five tools, cited
answers, no generative model in-server. Looking for feedback and
good-first-issue contributors (including non-coders via data/ornekler/).
