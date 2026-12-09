# Güvenlik

## Açık bildirme

Güvenlik açığını herkese açık issue olarak **yazmayın**. GitHub'ın gizli bildirim formunu kullanın:
[Report a vulnerability](https://github.com/ihsansoycelik/hukuk-mcp/security/advisories/new).

Bildirime şunları ekleyin: etkilenen sürüm, açığı yeniden üretme adımları ve olası etkisi. İlk
yanıtı en geç 7 gün içinde vermeyi hedefliyorum. Düzeltme yayımlanınca bildireni (isterse)
sürüm notunda anarım.

## Desteklenen sürümler

Yalnız npm'deki en son sürüm güvenlik düzeltmesi alır.

## Kapsam

Şunlar güvenlik açığı sayılır:

- Korpus metninin (kanun, karar) talimat gibi işlenmesi: kod çalıştırma, kabuk komutu, başka araç
  çağrısı ya da yanıtın biçimini korpustan gelen metinle ele geçirme (AGENTS.md, değişmez 6).
- Sorgu sırasında ağa çıkılması ya da sorunun sunucu dışına gönderilmesi.
- `--http` kipinde varsayılan ayarlarla (`127.0.0.1`) dışarıdan erişim.
- npm paketine, `.mcpb` paketine ya da yayın hattına kötü niyetli kod sokulabilmesi.
- Pakette kişisel veri ya da sır bulunması.

Şunlar güvenlik açığı değildir, normal issue açın:

- Yanlış ya da eksik hukuki yanıt ("Yanlış veya eksik yanıt" şablonu).
- `--http` kipini kendi TLS ve erişim katmanınız olmadan internete açmanın sonuçları.

## Tedarik zinciri

- npm sürümleri GitHub Actions'tan [npm provenance](https://docs.npmjs.com/generating-provenance-statements)
  ile yayımlanır; paketin hangi commit'ten derlendiği npm sayfasında görünür.
- Bağımlılık ve Action güncellemeleri Dependabot ile izlenir, Action'lar commit SHA'sına sabitlenir.
- Depo [OpenSSF Scorecard](https://scorecard.dev/viewer/?uri=github.com/ihsansoycelik/hukuk-mcp)
  ile haftalık puanlanır.
