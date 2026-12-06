# Türk hukuku bağlam kapısı — uygulama planı

> Tarih: 2026-12-05. Sahibi: Lead. Bu belge `PLAN.md` / `PLAN-v0.3.md` / `PLAN-BURO.md`
> üzerine **Türk hukuku bağlamsal doğruluk** filtresini koyar. Genel IR skoru tek başına
> “pozitif” sayılmaz. Karar kaydı: [ADR-008](adr/ADR-008-tr-baglam-kapisi.md).

## 0. Bağlam filtresi

Bir değişiklik ancak şunların hepsine evet diyorsa kabul edilir:

1. **Doğru otorite** — İBK / HGK / daire / BAM / ilk derece; bozulmuş BAM emsal değil.
2. **Doğru yürürlük** — olay tarihindeki madde; mülga (818, 4077, 506…) sessiz güncel değil.
3. **Doğru usul** — hakem heyeti, 73/A, görevli merci, SGK itiraz yolu.
4. **Doğru dil eşlemesi** — vatandaş dili → Türk hukuk kavramı (`t/` / `s/` yaprağı).
5. **Kaynak Türk resmi** — mevzuat.gov.tr / RG / Bedesten–Yargıtay–Emsal.

Hit@5 artıp yanlış daireyi veya bozulmuş emsali öne çıkarmak **regresyon**dır.

## 1. Dilimler

| Dilim | Durum | Not |
| --- | --- | --- |
| P0-A yürürlük / mülga / as-of | kodda (madde_degisiklik + MULGA_KANUNLAR + fail-closed) | şema + parser mevcut |
| P0-B temyiz + bozma cezası | bu PR | `ust_inceleme` şemada; aramada bozulmuş BAM cezası |
| P0-C alan filtresi + hukuki ilgililik | bu PR | bedesten alan filtresi; eval etiket kuralı |
| P0-D GSS `odeme_suresi_son` | bu PR | `HukukSorInput` alanı |
| P1 Türkçe köprü | bu PR | `esanlam` genişletme; embedding kapısı belgelendi |
| P2 RG yayılım iskeleti | bu PR | `pipeline/collect/rg.py` (1 req/sn) |
| P2-B SAYI_UYUSMUYOR | bu PR | Kore NUMBER_MISMATCH → süre/oran/TL; yalnız TR miktarlar |
| P2-C BAM hedef export | bu PR | `scripts/export-bam-hedefli.ts` → `MODE=bam_hedefli` |
| P2 alan genişliği (iş/kira/icra) | açık | P0 yeşil olmadan başlanmaz |

## 1b. 2026 uluslararası hukuk MCP dersleri (TR’ye uyarlama)

Kaynaklar README/CHANGELOG düzeyinde **BELGE**; ölçüm değil. Yalnız Türk hukuku
kapsamında kalınır; sorgu yolunda LLM yok.

| Peer (BELGE) | Güçlü sinyal | Bizim uyarlama |
| --- | --- | --- |
| [`chrisryugj/korean-law-mcp`](https://github.com/chrisryugj/korean-law-mcp) | `verify_citations` → NUMBER_MISMATCH / CONTENT_MISMATCH / as-of (README/CHANGELOG) | `dogrula` + `SAYI_UYUSMUYOR`; as-of fail-closed zaten |
| [`lexifina/global-law`](https://github.com/lexifina/global-law) (yıldız: `docs/PLAN-BURO.md` ile aynı kaynak; anlık sayı `doğrulanamadı`) | tarih + atıf kimliği zorunlu (BELGE: PLAN-BURO) | `as_of`, çözümlenebilir `[m:]`/`[k:]`, bütçe |
| TR rakipler (`docs/RAKIPLER.md`) | canlı fetch, çok araç | bilinçli tersi: offline SQLite, 5 araç, kural motoru |

## 2. Ölçüm (Türk bağlamı)

| Metrik | Pozitif sayılır |
| --- | --- |
| Recall@5 / Hit@5 | Aynı uyuşmazlık + ilgili madde ailesi + bozulmamış / bağlayıcılık uygun |
| Madde getirme | Kararın dayandığı `m:…` kimlikleri |
| Yönlendirme | Doğru yaprak; alan dışı tuzak = belirsiz |
| Kural | Tebliğ yılı + dayanak + `onay_durumu` |
| Atıf | Kimlik var **ve** mülga/bozulmuş/kapsam durumu doğru |
| As-of | Yanlış sürüm metni dönülmemesi |

Fixture %98 Recall Türk hukuku kalitesi **sayılmaz**.

## 3. Bilinçli dışarıda

- Embedding (kapı: TR altın sette +5 Recall@10, bozulmuş emsal oranı artmaz, paket &lt;25 MB).
- Alan filtresiz korpus şişirme.
- Sorgu yolunda LLM.
- AGPL rakip kodu; ADR-001 tavanı aşımı.
