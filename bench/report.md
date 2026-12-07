# hukuk-mcp — ölçüm raporu

> Bu rapor `bench/` altındaki harness tarafından üretilir. Her hücrenin kaynağı **ÖLÇÜLDÜ / BELGE / TAHMİN** olarak işaretlenmiştir. Rakip gecikmesi ölçülmemiştir; modellenen süreler TAHMİN'dir.

- Rapor üretimi: 2026-12-07T18:31:02.668Z
- Tokenizer: `gpt-tokenizer/encode (cl100k_base)` (sunucunun bütçede kullandığı tokenizer'ın aynısı)
- Tip kontrolü: **yeşil (0 hata)** (`node_modules/.bin/tsc --noEmit -p tsconfig.json`, 2026-12-07T18:30:28.420Z)
- Sunucu commit: `fcd1d3a` · Node `v22.23.4`
- Anlık görüntü: sunucu `index.ts#c005529bfb1c5037`, 16 kaynak dosya hash'lendi, db#2592900e07275cac (repo'da git yok; bu yüzden commit yerine içerik hash'i kaydediliyor)
- Ölçüm: hukuk_sor × 20 tekrar, taşıma `stdio (StdioClientTransport)`, sunucu `/home/ubuntu/code/lab/hukuk-mcp/packages/mcp-server/src/index.ts`
- Ölçülen veritabanı: `/home/ubuntu/code/lab/hukuk-mcp/data/build/hukuk.db` (54.1 MB) · ölçüm anı: 2026-12-07T18:30:00.651Z
- Korpus sürümü: `v20261126.168861017` · 14 mevzuat · 5266 madde · 3018 karar · 65 düğüm · 49 kart · 58 parametre satırı

## 1. Her tur ödenen sabit maliyet (araç tanımları)

Araç tanımları modelin her turunda yeniden gönderilir. Aşağıdaki tablo `tools/list` cevabının JSON'u üzerinden `gpt-tokenizer` ile sayılmıştır.

| yüzey | araç | tanım token | kanıt | not |
| --- | --- | --- | --- | --- |
| **hukuk-mcp (bu sunucu)** | 5 | **1125** | ÖLÇÜLDÜ | gerçek tools/list payload'ı |
| afsozer/dayanak — core profil | 11 | 713 | BELGE | belgelenen parametrelerden kuruldu, açıklama yok |
| afsozer/dayanak — full profil (47 araç) | 47 | 3053 | KARIŞIK | araç sayısı belgeli, şemalar varsayım |
| saidsurucu/yargi-mcp (ayna: MCYBA/yargi-mcp) — 28 araç | 28 | 1820 | KARIŞIK | araç sayısı belgeli, şemalar varsayım |
| utkumtin/mevzuat-mcp (fork: mertcanureten) — 18 araç | 18 | 1265 | BELGE | belgelenen parametrelerden kuruldu, açıklama yok |
| ayzekhdawy/turkiye-mcp — 31 araç | 31 | 2015 | KARIŞIK | araç sayısı belgeli, şemalar varsayım |
| aydincan/turk-hukuku-ictihat-mcp — 2 araç | 2 | 117 | BELGE | belgelenen parametrelerden kuruldu, açıklama yok |
| aydincan/turk-hukuku-mevzuat-mcp — 4 araç | 4 | 158 | BELGE | belgelenen parametrelerden kuruldu, açıklama yok |

**Dürüst okuma (bu bölüm önemli).** Rakip şemaları **nesir açıklaması olmadan** kuruldu; gerçek payload daha büyüktür, yani o sütun bir **alt sınırdır**. Buna rağmen:

- Bizim 5 aracımız **1125 token** (ÖLÇÜLDÜ). dayanak'ın 11 core aracının **açıklamasız** şema alt sınırı **713 token** — yani çıplak şema karşılaştırmasında biz **1.58× daha pahalıyız**. "Az araç = her zaman az token" iddiası **yanlıştır**; araç başına açıklama maliyeti belirleyici.
- dayanak core için **20.000 karakter** docstring bütçesi belgeliyor → ölçtüğümüz 3.38 karakter/token oranıyla ≈ **5917 token**. Şema + bu açıklama ≈ **6630 token** (TAHMİN); bu durumda biz **5.89× daha ucuzuz**.
- 47 araçlı full profilin açıklamasız alt sınırı **3053 token** → biz **2.71× daha ucuzuz**; açıklamalar eklenince fark büyür.
- Sonuç: avantajımız **araç sayısından** çok **tanım başına maliyet** ve **tur başına çağrı** sayısında. Kendi tanımlarımız kısaltıldı (1.200 → 1125 token, ölçüldü); en büyük kalem `hukuk_sor` (353 token, toplamın ~%31'ü).

Kaynak (docstring bütçesi): [dayanak MCP_CONTRACTS](https://github.com/afsozer/dayanak/blob/master/docs/MCP_CONTRACTS.md).

### İlk tur toplamı (tanım + tek yanıt)

| yüzey | tanım token | tek yanıt token | ilk tur toplam | kanıt |
| --- | --- | --- | --- | --- |
| hukuk-mcp | 1125 | 895 | **2020** | ÖLÇÜLDÜ |
| dayanak core (11 araç), 4 çağrı | 713 | 6278 | 6991 | KARIŞIK |
| dayanak core, iyimser 2 çağrı | 713 | 3139 | 3852 | KARIŞIK |
| dayanak full (47 araç), 4 çağrı | 3053 | 6278 | 9331 | KARIŞIK |

Oran (ilk tur toplamı, rakip/biz): core 4 çağrı **3.46×**, core iyimser 2 çağrı **1.91×**, full **4.62×**.

Taban yanıt token'ı 6278 (2 arama + 2 tam metin; tam metin medyanı 2204 token, kendi korpusumuzdan ÖLÇÜLDÜ). İyimser model tek arama + tek tam metin varsayar: 3139 token.

## 2. Senaryo bazında

Her senaryo gerçekçi bir vatandaş sorusudur (`bench/scenarios.jsonl`). Bizim sütunlarımız gerçek MCP çağrısıdır; taban sütunları modelledir.

| senaryo | biz çağrı (ÖLÇÜLDÜ) | biz yanıt tok (ÖLÇÜLDÜ) | biz p50 ms (ÖLÇÜLDÜ) | taban çağrı (TAHMİN) | taban tok (KARIŞIK) | taban ms (TAHMİN) | token oranı vs core | token oranı vs full | süre oranı (model/biz) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| arac-sanziman | 1 | 1239 | 20.37 | 4 | 6278 | 3760 | 2.96× | 3.95× | 184.59× |
| telefon-kapanma | 1 | 1045 | 15.71 | 4 | 6278 | 3760 | 3.22× | 4.30× | 239.34× |
| koltuk-cayma | 1 | 1084 | 27.81 | 4 | 6278 | 3760 | 3.16× | 4.22× | 135.20× |
| tesisat-yarim-is | 1 | 246 | 5.51 | 4 | 6278 | 3760 | 5.10× | 6.81× | 682.40× |
| depozito-odemiyor | 1 | 249 | 5.28 | 4 | 6278 | 3760 | 5.09× | 6.79× | 712.12× |
| kart-aidat | 1 | 834 | 14.98 | 4 | 6278 | 3760 | 3.57× | 4.76× | 251.00× |
| spor-salonu-uyelik | 1 | 595 | 15.64 | 4 | 6278 | 3760 | 4.06× | 5.43× | 240.41× |
| otel-iptal | 1 | 901 | 15.72 | 4 | 6278 | 3760 | 3.45× | 4.61× | 239.19× |
| ucus-rotar | 1 | 218 | 7.57 | 4 | 6278 | 3760 | 5.21× | 6.95× | 496.70× |
| ikinci-el-arac-motor | 1 | 1253 | 36.48 | 4 | 6278 | 3760 | 2.94× | 3.92× | 103.07× |
| dogalgaz-fatura | 1 | 1023 | 39.51 | 4 | 6278 | 3760 | 3.25× | 4.34× | 95.17× |
| mobilya-gecikme | 1 | 241 | 5.16 | 4 | 6278 | 3760 | 5.12× | 6.83× | 728.68× |
| hakem-heyeti-sure | 1 | 911 | 16.85 | 4 | 6278 | 3760 | 3.43× | 4.58× | 223.15× |
| kidem-tazminat | 1 | 232 | 4.96 | 4 | 6278 | 3760 | 5.15× | 6.88× | 758.06× |
| kredi-dosya-masrafi | 1 | 947 | 14.75 | 4 | 6278 | 3760 | 3.37× | 4.50× | 254.92× |
| internet-hiz | 1 | 705 | 31.95 | 4 | 6278 | 3760 | 3.82× | 5.10× | 117.68× |
| eticaret-kayip-kargo | 1 | 839 | 14.77 | 4 | 6278 | 3760 | 3.56× | 4.75× | 254.57× |
| servis-aramizda | 1 | 1376 | 31.83 | 4 | 6278 | 3760 | 2.80× | 3.73× | 118.13× |
| sgk-10-90-gun | 1 | 895 | 19.7 | 4 | 6278 | 3760 | 3.46× | 4.62× | 190.86× |
| gss-prim-borcu | 1 | 502 | 47.05 | 4 | 6278 | 3760 | 4.30× | 5.74× | 79.91× |
| issizlik-odenegi-700 | 1 | 931 | 24.76 | 4 | 6278 | 3760 | 3.40× | 4.54× | 151.86× |

**Gecikme oranı nasıl okunmalı.** Son sütun, modellenen canlı yolun (4 çağrı × 940 ms) bizim ölçülen p50'mize oranıdır. Oranı büyüten şey **ağ varsayımıdır**, ölçülmüş bir rakip değildir; bu yüzden sütun bir yarış iddiası değil, **mimari fark** göstergesidir (sorgu yolunda ağ yok).

## 3. Bizim sunucunun ölçülen ayrıntısı

| araç | tanım token | pay |
| --- | --- | --- |
| `hukuk_sor` | 353 | %31.4 |
| `derinles` | 189 | %16.8 |
| `ara` | 234 | %20.8 |
| `hesapla` | 136 | %12.1 |
| `dogrula` | 211 | %18.8 |

- Toplam tanım: **1125 token / 5 araç** (ÖLÇÜLDÜ)
- Soğuk başlangıç (spawn → ilk `tools/list`): **1857.98 ms** (ÖLÇÜLDÜ)
- `tools/list` gidiş-dönüşü: **16.48 ms** (ÖLÇÜLDÜ)
- Yanıt token medyanı: **895**, en yüksek: **1467** (ÖLÇÜLDÜ)
- Gecikme (kararlı hal, senaryo başına ilk çağrı hariç): p50 **17.8 ms**, p95 **46.4 ms** (yerel stdio; ÖLÇÜLDÜ)
- Senaryo başına ilk çağrı: p50 **25.63 ms**, p95 **77.02 ms** (ÖLÇÜLDÜ)
- Bütçeye uyum (`butce` alanına göre): **21/21** (ÖLÇÜLDÜ)

Yapısal kontrol (ÖLÇÜLDÜ): 21 yanıtın **21**'inde çözümlenebilir atıf kimliği (`m:`, `k:`, `t/`, `s/`, `a:`), **16**'inde `YOL` (eylem yol haritası) bölümü bulundu.

**Ölçüm tekrarı (ÖLÇÜLDÜ).** 3 koşu: p50 4.3 / 4.51 / 2.92 ms, p95 21.64 / 17.87 / 9.93 ms, soğuk başlangıç 459.66 / 652.72 / 775.66 ms. Kayıtlı ölçüm `measurements-hukuk-run1.json` (medyan p50).
Sebep: Gerçek korpus (data/build/hukuk.db, surum v20261022.436046465) ile 3 koşu; medyan p50'li koşu (measurements-hukuk-run1.json) measurements.json olarak kaydedildi. Makine paylaşımlı. Ölçüm anındaki load average: `4.54, 3.95, 4.92` (8 CPU). Yani bu sayılar **alt sınır değil**, paylaşımlı bir makinede ölçülmüş gerçek değerlerdir.

Bölüm bulunma sayıları: `DÜĞÜM` 16 · `ÖZET` 16 · `KURALLAR` 16 · `HAKLAR` 16 · `YOL` 16 · `EKSİK OLGULAR` 14 · `KARARLAR` 10 · `DERINLES` 16 · `NOT` 1

### Korpus ve kapsam

_Satır sayıları rapor üretim anında okunur; ölçüm anındaki DB hash'i yukarıdadır. Korpus derlemesi sürüyorsa sayılar ölçümden sonra değişmiş olabilir._

| varlık | satır |
| --- | --- |
| mevzuat | 14 |
| madde | 5266 |
| karar | 3018 |
| dugum | 65 |
| kart | 49 |
| kural_parametre | 58 |

**Kapsam (ÖLÇÜLDÜ):** 21 senaryonun **16**'i doğrudan yanıt üretti, **5**'i `BELİRSİZ DÜĞÜM` ("hangi konu?") netleştirmesi istedi, **0**'i `DUGUM_BULUNAMADI` fallback'ine düştü. Netleştirme ve fallback, ontoloji o konuyu tanımıyorsa **doğru** davranıştır (yanlış düğüme emin cevap vermekten iyidir) ama kapsam boşluğu olarak raporlanır.

**Atıf çözümlenebilirliği (ÖLÇÜLDÜ):** yanıtlarda geçen **93** benzersiz kimliğin **93**'i ölçülen veritabanında bulundu.

## 4. Veritabanı karşılaştırması (aynı sunucu, farklı korpus)

Sunucu aynı; yalnızca `HUKUK_DB` değişiyor. Bu tablo, cevap kalitesinin koddan çok **korpusun doluluğuna** bağlı olduğunu gösterir. Hepsi ÖLÇÜLDÜ.

| veritabanı | yanıt | fallback | yanıt tok (p50) | p50 ms | p95 ms | ölçüm |
| --- | --- | --- | --- | --- | --- | --- |
| `<repo>/bench/results/merged.db` | 15 | 3 | 221 | 6.22 | 21.8 | 2026-10-22T15:00:31.918Z |
| `<repo>/data/build/fixture.db` | 15 | 3 | 221 | 3.89 | 16.2 | 2026-10-22T14:59:48.242Z |
| `<repo>/data/build/hukuk.db` | 16 | 0 | 814 | 2.92 | 9.93 | 2026-10-22T19:30:54.122Z |
| `data/build/hukuk.db` | 16 | 0 | 895 | 17.8 | 46.4 | 2026-12-07T18:30:00.651Z |

## 5. Yöntem

**Bizim taraf (ÖLÇÜLDÜ).** `bench/measure.ts` sunucuyu gerçek bir MCP istemcisi gibi başlatır (`StdioClientTransport`), `tools/list` payload'ını alır, her senaryo için `hukuk_sor` çağırır ve dönen metnin token'ını `gpt-tokenizer` ile sayar. Gecikme duvar saatiyle ölçülür; ilk çağrı JIT/ısınma etkisini dışlamak için tekrarlanır (`--iterations`).

**Taban taraf (BELGE + TAHMİN).** Rakibin araç yüzeyi, kamuya açık dokümandaki araç sayısı ve parametre listelerinden yeniden kurulur; açıklamalar eklenmez (alt sınır). Sorgu başına çağrı zinciri ve canlı tur süresi varsayımdır ve `bench/baseline.ts` içinde tek tek sabit olarak yazılıdır. Rakip gecikmesi **ölçülmedi**.

**Varsayımlar (tamamı `bench/baseline.ts` içinde):**

| varsayım | değer | kaynak |
| --- | --- | --- |
| arama başına sonuç | 5 | TAHMİN |
| sonuç başına metadata | 80 token | TAHMİN |
| snapshot/snippet | 360 karakter ≈ 107 token | BELGE (360 karakter) + ÖLÇÜLDÜ (token dönüşümü) |
| tam karar metni | 2204 token (medyan) | ÖLÇÜLDÜ — kendi korpusumuz |
| sorgu başına çağrı (standart) | 4 | TAHMİN |
| sorgu başına çağrı (iyimser) | 2 | TAHMİN |
| canlı tur süresi | 900 ms | TAHMİN |
| çağrı başına ayrıştırma | 40 ms | TAHMİN |

## 6. Yeniden üretim

```bash
# 0) bağımlılıklar (gpt-tokenizer + MCP SDK zaten kök package.json'da)
pnpm install

# 1) korpus (gerçek db varsa atlanır; yoksa fixture + gerçek mevzuat birleştirilir)
node bench/merge-dbs.ts              # -> bench/results/merged.db (data/build'e dokunmaz)

# 2) bizim sunucu (server yoksa PENDING kaydı yazar, çıkış kodu 0)
node bench/measure.ts --db data/build/hukuk.db --iterations 20   # --only <id> --verbose

# 3) rakip alt sınırı (ağ gerekmez)
node bench/baseline.ts               # --live-rtt ile tek istek ölçümü (1 req/s, kendi UA)

# 4) raporu yeniden üret (tip kontrolü kaydı bench.ts içinde)
node bench/report.ts
```

Tek komut: `node bench/bench.ts` (sırayla typecheck → measure → baseline → report).

## 7. Sınırlar (dürüstlük bölümü)

1. **Rakip gecikmesi ölçülmedi.** Taban süre sütunu varsayılan tur süresiyle modellenmiştir. `--live-rtt` yalnızca *bu ağdan mevzuat.gov.tr'ye tek isteğin* süresini ölçer; rakip sunucunun uçtan uca süresi değildir.
2. **Rakip şemaları açıklamasız kuruldu.** Gerçek payload daha büyüktür; tablo alt sınırdır. Açıklama payı için dayanak'ın belgelenmiş 20.000 karakter docstring bütçesi ayrıca raporlanır.
3. **Senaryolar 5 aracın kapsamına göre seçildi** ve `bugun` sabitlendi (2026-10-22). Farklı bir gün, kural sonuçlarını değiştirir; token/gidiş-dönüş sayılarını değiştirmez.
4. **Ölçüm yerel stdio üzerindedir.** Ağ taşıması (streamable-http) ve istemci tarafı model gecikmesi kapsam dışıdır.
5. **Korpus hareketli bir hedefti.** Ölçüm tek bir DB sürümüne (`meta.surum`, yukarıda) aittir; korpus derlemesi sürerken yeniden üretim farklı satır sayıları verebilir. Bu yüzden her ölçüm kendi DB hash'ini ve sürümünü taşır.
6. **Token sayısı `gpt-tokenizer` (cl100k_base) iledir.** Başka bir modelin tokenizer'ı farklı sayar; sunucunun bütçesi de bu tokenizer'a göre tanımlıdır, bu yüzden iç tutarlılık var, modeller arası karşılaştırma için +-%10 oynama beklenmelidir.

## 8. Örnek yanıt (kırpılmış)

**arac-sanziman** — 1239 token, 20.37 ms, bütçe içinde: evet

```text
DÜĞÜM t/ayipli-mal/arac (güven 0.52) | kart v1 taslak | sürüm v20261126.168861017 NEDEN tetik: "araba", "otomobil", "şanzıman" ÖZET Satın aldığınız araçta teslimden sonra ortaya çıkan arıza ayıplı mal sayılabilir; bu durumda satıcıya karşı 
```

**telefon-kapanma** — 1045 token, 15.71 ms, bütçe içinde: evet

```text
DÜĞÜM t/ayipli-mal/elektronik (güven 0.35) | kart v1 taslak | sürüm v20261126.168861017 NEDEN tetik: "telefon" ÖZET Telefon, bilgisayar veya televizyon gibi bir cihaz arızalandığında ayıplı mal hükümleri uygulanır; satıcıya karşı dört seçim
```

**koltuk-cayma** — 1084 token, 27.81 ms, bütçe içinde: evet

```text
DÜĞÜM t/mesafeli-sozlesme/cayma-hakki (güven 0.32) | kart v1 taslak | sürüm v20261126.168861017 NEDEN tetik: "internetten aldım", "cayma" ÖZET İnternet, telefon veya posta yoluyla kurulan mesafeli sözleşmelerde, gerekçe göstermeden ve cezai
```

**tesisat-yarim-is** — 246 token, 5.51 ms, bütçe içinde: evet

```text
BELİRSİZ DÜĞÜM | sürüm v20261126.168861017 HANGİ KONU? 1) t/ayipli-hizmet/tamir-servis (0.28) — Onarım sonrası arızanın devam etmesi, yeni hasar oluşması, parça takılmaması veya süresinde tamamlanmaması. 2) s/saglik/katilim-payi-iadesi (0.2
```

---

Üretim: `node bench/report.ts` · Taban modeli: `bench/baseline.ts` · Senaryolar: `bench/scenarios.jsonl` (21 adet) · Rapor zamanı: 2026-12-07T18:31:02.830Z
