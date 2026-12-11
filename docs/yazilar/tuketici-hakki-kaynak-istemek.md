# Tüketici hakkını yapay zekaya sorarken kaynak istemek

TR taslak (Medium / LinkedIn / hukuk fakültesi toplulukları). Sayılar ÖLÇÜLDÜ etiketli
kaynaklara dayanır; abartmayın. Yayın tarihi: _sahip doldurur_.

## Sorun

Genel modeller Türkçe tüketici ve SGK sorularında madde numarası ve süre uydurabiliyor.
Kaynaksız “hakkınız var” cümlesi, yanlış güven üretir.

## Ne farklı

[hukuk-mcp](https://github.com/ihsansoycelik/hukuk-mcp) bir MCP sunucusu. Olayı anlatırsınız;
tek çağrıda süre, merci ve **korpusta var olan** madde/karar kimlikleri döner. Sorgu
yolunda üretken model yok; paket çevrimdışı çalışır (`npx -y hukuk-mcp`).

Ölçülen yönlendirme top-1 ≈ %97; p95 ≈ 22 ms. İçtihat araması Recall@5 henüz %50 — kapıyı
geçmiyoruz; bunu açık yazıyoruz.

## Nasıl katkı

Yanlış yanıt görürseniz dayanaklı issue açın. Kod bilmiyorsanız
`data/ornekler/` altına tek satır soru ekleyin. Bu hukuki danışmanlık değildir; acil
durumda avukat veya baro adli yardım.

## Bağlantı

npm: `hukuk-mcp` · plan: `docs/PLAN-GRANT.md` · kalite: `docs/KALITE.md`.
