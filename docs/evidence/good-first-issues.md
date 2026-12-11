# Good first issue taslakları (15)

GitHub Issues yazma yetkisi bu ajan oturumunda yok (`gh` salt okunur). Lead veya yetkili
hesap bunları açıp `good first issue` + `help wanted` etiketlesin. Çoğu madde tek PR’lık iş;
aşağıda “yalnız issue” diye işaretlenenler hariç.

Şablon: [`.github/ISSUE_TEMPLATE/good-first-issue.md`](../../.github/ISSUE_TEMPLATE/good-first-issue.md).
Kod bilmeden katkı: [`data/ornekler/`](../../data/ornekler/README.md) — tek satır örnek soru.

1. **Ontoloji — ayıplı mal örnek cümle**  
   `packages/ontology/tuketici.yaml` içinde `t/ayipli-mal` (veya alt yaprak) için 3 yeni
   doğal dil örnek cümle; test kırılmamalı (`pnpm check`).

2. **Ontoloji — mesafeli satış örnek cümle**  
   Aynı dosyada mesafeli/cayma yaprağına 3 örnek; mevcut anahtarlarla çakışmasın.

3. **Ontoloji — SGK işsizlik ödeneği örnek**  
   `packages/ontology/sgk.yaml` ilgili yaprağa 2–3 vatandaş dilinde soru.

4. **Kart — `[teyit bekliyor]` tarama listesi**  
   `packages/ontology/cards` veya parametrelerde etiketi olanları listeleyen kısa markdown
   PR’si (`docs/evidence/teyit-bekleyenler.md`); değer değiştirme.

5. **EN — ROADMAP bir cümle düzeltmesi**  
   `docs/ROADMAP.md` English bölümünde dilbilgisi / netlik PR’si (anlam değişmeden).

6. **README — Codex kurulum satırını doğrula**  
   README’deki Codex `config.toml` örneğini Codex dokümanıyla karşılaştır; kırıkysa düzelt.

7. **Fixture — yeni tuzak sorusu önerisi** *(yalnız issue)*  
   Alan dışı bir soruyu eval/yönlendirme altın setine aday olarak issue’da yaz; kod PR’si yok.

8. **PARAMETRE — kaynak URL’si boş mu?** *(yalnız issue)*  
   `packages/rules/src/parametreler.ts` içinde `kaynak_url` boş/şüpheli satırları listele
   (düzeltmeden); issue’ya tablo yapıştır.

9. **demo.svg altyazı tutarlılığı**  
   `docs/demo.svg` ile README örnek sorusunun aynı olduğunu kontrol et; sapma varsa düzelt PR’si.

10. **SUPPORT — etiket sözlüğü örneği**  
    `SUPPORT.md` etiket tablosuna bir satırlık “yeni katkımcıya hangi şablon” notu ekle
    (anlam değişmeden netlik).

11. **Örnek soru — `data/ornekler/` tek satır**  
    `data/ornekler/tuketici.md` veya `sgk.md` dosyasına vatandaş dilinde bir soru satırı ekle
    (kişisel veri yok). `pnpm check` gerekmez; incelemeci fixture’a taşıyabilir.

12. **Kart çevirisi EN — bir kart özeti**  
    `packages/ontology/cards` içinden bir kartın kısa EN özetini `docs/evidence/` altına
    markdown olarak ekle (kart kimliği + 2–3 cümle); hukuki değer uydurma.

13. **Yanlış yanıt → CHANGELOG adı** *(yalnız issue + isteğe bağlı PR)*  
    Yanlış yanıt issue’su aç; düzeltmeyi maintainer yazar. İsteğe bağlı: adınızı
    `CHANGELOG.md` “Teşekkür” satırına ekleyen küçük PR (maintainer onayından sonra).

14. **Ontoloji — abonelik iptali örnek cümle**  
    `tuketici.yaml` abonelik/üyelik yaprağına 2 doğal dil soru.

15. **Liste — `listings.md` bir URL doğrula**  
    `docs/evidence/listings.md` satırlarından birini tarayıcıda kontrol et; kırık/eksikse
    durum sütununu güncelleyen PR.
