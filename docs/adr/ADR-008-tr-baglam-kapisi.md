# ADR-008 — Türk hukuku bağlam kapısı

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-05
- **Karar:** Kalite kapıları ve retrieval “kazanımları” yalnızca **Türk hukuku
  bağlamsal doğruluk** ile geçer. Genel lexical/IR artışı tek başına yayın gerekçesi
  değildir. Uygulama planı: [`docs/PLAN-TR.md`](../PLAN-TR.md).
- **İlgili:** ADR-001, ADR-004, ADR-005, PLAN.md §11–12, PLAN-BURO, `eval/`, `packages/retrieval`

## Bağlam

Sistem Türk tüketici hukuku (6502) ve SGK (5510/4447) için derlenmiş bir korpus
üzerinde deterministik yanıt verir. Yabancı hukuk MCP’lerinden alınan desenler
(as-of, temyiz zinciri, atıf disiplini) yararlıdır; fakat ölçüm dili “Recall yükseldi”
ise yanlış BAM veya mülga madde sessizce “doğru” görünebilir.

## Karar

1. **Bağlayıcılık sert kuraldır.** `karar.agirlik` (İBK 95 … ilk derece 30) skor
   çarpanıdır; Yargıtay’da bozulmuş BAM `temsilci_uygun=false` ve ek ceza alır.
   Tetikleyici `ust_inceleme.ust_sonuc` alanıdır; bu alan Yargıtay metninden
   **sezgisel** çıkarılır (`/bozma/i`, `scripts/build-graph.ts`) — resmî künye
   kaydı değildir; yanlış negatif/pozitif riski vardır.
2. **Yürürlük fail-closed kalır.** Değişiklikli maddede `as_of` yoksa metin
   dönülmez; mülga kanun durum kodu `MULGA_KANUN`, eşleme tablosu `MULGA_KANUNLAR`
   ile yerini alan kanuna işaret eder (madde eşlemesi uydurulmaz).
3. **Alan filtresi zorunlu.** Toplama ve etiketleme tüketici + SGK kavram/daire
   ailesiyle sınırlıdır; ceza daireleri ve alan dışı kararlar korpusa girmez /
   yaprağa bağlanmaz. Bedesten varsayılanı `ALAN_FILTRE=1`.
4. **Hukuki ilgililik etiketi.** Yeni/gelecek altın etiketlerde “ilgili” = aynı
   uyuşmazlık tipi + ilgili madde ailesi (`m:6502/11` vb.); kök örtüşmesi yalnız
   aday üretimidir. Mevcut lay holdout etiketleri `eval/README.md` sözleşmesini
   korur (bkz. `eval/golden/README.md`).
5. **Embedding kapısı (tek kaynak).** Vektör yolu yalnız şu kapıların hepsi
   geçilirse açılır; ayrıntı ve arayüz ADR-004’te, ölçütler burada tekrarlanır
   ki drift olmasın:
   - TR holdout’ta Recall@10 ≥ **+5 puan** (TAHMİN) — **yalın FTS + halk dili
     köprüsüne** göre;
   - bozulmuş BAM / yanlış daire oranı artmaz;
   - sorgu p95 ek maliyet **&lt; 50 ms** (TAHMİN);
   - paket **&lt; 25 MB** sıkıştırılmış (TAHMİN);
   - ölçüm `eval/` holdout’ta (geliştirme setinde “kazanılmış” sayılmaz).

## Sonuçlar

- Olumlu: “daha iyi arama” iddiası Türk usul/otorite/yürürlük ile hizalanır.
- Maliyet: korpus büyümesi yavaşlar (filtreli çekim); etiketleme uzman/örneklem ister.
- Fixture Recall’ı gerçek kalite kanıtı sayılmaz (`eval/golden/README.md`).
