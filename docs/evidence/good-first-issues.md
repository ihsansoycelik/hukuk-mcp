# Good first issue taslakları (10)

GitHub Issues yazma yetkisi bu ajan oturumunda yok (`gh` salt okunur). Lead veya yetkili
hesap açılmayan maddeleri issue yapıp `good first issue` + `help wanted` etiketlesin.
Çoğu madde tek PR’lık iş; “yalnız issue” işaretliler hariç.

Şablon: [`.github/ISSUE_TEMPLATE/good-first-issue.md`](../../.github/ISSUE_TEMPLATE/good-first-issue.md).

1. ~~**Ontoloji — ayıplı mal örnek cümle**~~ — **yapıldı** (2026-12-10): `t/ayipli-mal/arac` +3
2. ~~**Ontoloji — mesafeli satış örnek cümle**~~ — **yapıldı**: `t/mesafeli-sozlesme/cayma-hakki` +3
3. ~~**Ontoloji — SGK işsizlik ödeneği örnek**~~ — **yapıldı**: `s/gelir/issizlik-odenegi` +3
4. ~~**Kart — `[teyit bekliyor]` tarama listesi**~~ — **yapıldı**: [`teyit-bekleyenler.md`](teyit-bekleyenler.md)
5. **EN — ROADMAP bir cümle düzeltmesi**  
   `docs/ROADMAP.md` English bölümünde dilbilgisi / netlik PR’si (anlam değişmeden).
6. **README — Codex kurulum satırını doğrula**  
   README’deki Codex `config.toml` örneğini Codex dokümanıyla karşılaştır; kırıkysa düzelt.
7. **Fixture — yeni tuzak sorusu önerisi** *(yalnız issue)*  
   Alan dışı bir soruyu eval/yönlendirme altın setine aday olarak issue’da yaz; kod PR’si yok.
8. **PARAMETRE — kaynak URL’si boş mu?** *(yalnız issue)*  
   `packages/rules/src/parametreler.ts` içindeki **tüm** parametrelerde `kaynak_url`
   boş/şüpheli satır var mı diye bak (yalnız `teyit-bekleyenler.md` değil); varsa issue’ya yaz.
9. **demo.svg altyazı tutarlılığı**  
   `docs/demo.svg` ile README örnek sorusunun aynı olduğunu kontrol et; sapma varsa düzelt PR’si.
10. ~~**SUPPORT — etiket sözlüğü örneği**~~ — **yapıldı**: SUPPORT.md’ye yeni katkımcı satırı

Açık kalan: 5, 6, 7, 8, 9. Lead: bunları GitHub Issues olarak aç.
