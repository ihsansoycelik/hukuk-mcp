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
   çarpanıdır; Yargıtay’da bozulmuş BAM `temsilci_uygun=false` ve ek ceza alır
   (`ust_inceleme.ust_sonuc ~ bozma`).
2. **Yürürlük fail-closed kalır.** Değişiklikli maddede `as_of` yoksa metin
   dönülmez; mülga kanun `MULGA_KANUN` ile yerini alan kanuna işaret eder
   (madde eşlemesi uydurulmaz).
3. **Alan filtresi zorunlu.** Toplama ve etiketleme tüketici + SGK kavram/daire
   ailesiyle sınırlıdır; ceza daireleri ve alan dışı kararlar korpusa girmez /
   yaprağa bağlanmaz.
4. **Hukuki ilgililik etiketi.** Altın sette “ilgili” = aynı uyuşmazlık tipi +
   ilgili madde ailesi (`m:6502/11` vb.); kök örtüşmesi yalnız aday üretimi içindir.
5. **Embedding kapısı.** ADR-004 arayüzü korunur; vektör ancak TR holdout’ta
   Recall@10 ≥ +5 puan, bozulmuş/yanlış-daire oranı artmaz, p95 &lt; 50 ms,
   paket &lt; 25 MB ise açılır.

## Sonuçlar

- Olumlu: “daha iyi arama” iddiası Türk usul/otorite/yürürlük ile hizalanır.
- Maliyet: korpus büyümesi yavaşlar (filtreli çekim); etiketleme uzman/örneklem ister.
- Fixture Recall’ı gerçek kalite kanıtı sayılmaz (`eval/golden/README.md`).
