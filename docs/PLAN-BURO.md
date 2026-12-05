# Profesyonel büro akışı için hukuk-mcp geliştirme planı

> Tarih: 2026-12-01. Sahibi: Lead + ürün. Bu belge `docs/PLAN.md` ve `docs/PLAN-v0.3.md`
> üzerine **büro / avukat iş akışı** katmanını ekler; vatandaş odaklı v1’i iptal etmez.
> Sayılar belgede **ÖLÇÜLDÜ / BELGE / TAHMİN** ile etiketlenir (AGENTS.md §1.10).

## 0. Karar özeti

`hukuk-mcp` bugün **vatandaş** için güçlü: 5 araç, tek çağrıda kart + kural + atıf,
çevrimdışı SQLite, sorgu yolunda LLM yok, token bütçesi birinci sınıf (ÖLÇÜLDÜ:
araç tanımı 885 token, `hukuk_sor` p50 ≈814 token, p95 gecikme ≈22 ms; bkz.
`bench/report.md`).

Profesyonel büro için aynı çekirdeği bozmadan şu boşluklar kapanmalı:

1. **Zaman boyutu (as-of):** olay tarihindeki madde metni / değişiklik uyarısı.
2. **İçtihat grafiği:** temyiz zinciri, bozulmuş karar bayrağı, madde↔karar atıf.
3. **Korpus derinliği:** Recall@5 hedefi (%85) altında (ÖLÇÜLDÜ %50,1 — `docs/KALITE.md`).
4. **Büro dili + paket:** vatandaş kartı yanında “araştırma paketi” (bundle) ve
   atıf disiplini.
5. **Alan genişliği:** tüketici + SGK ötesi (iş, kira, icra, idare) — ontoloji +
   parametre + karar filtresi; **araç sayısı 5’te kalır**.

**Kırmızı çizgiler (değişmez):** sorgu yolunda üretken LLM yok; hukuki değerler
tarihli parametre tablosunda; `Date.now()` kurallarda yok; 5 araç; yanıt bütçesi;
atıfsız iddia yok; AGPL/rakip kod kopyalanmaz.

---

## 1. Referanslar — ne alındı, ne alınmadı

İncelenen modern / yüksek kullanımlı hukuk MCP’leri (2026-12 GitHub + README):

| Referans | Yıldız (BELGE) | Alınacak desen | Alınmayacak |
| --- | ---: | --- | --- |
| [chrisryugj/korean-law-mcp](https://github.com/chrisryugj/korean-law-mcp) | ~2.9k | 42 API → **10 görünür araç**; `verify_citations` / `cite_check` / `applicable_law` (as-of); mülga yönlendirme; tool-definition token kesimi | Canlı API bağımlılığı; 60+ gizli araç; sorgu anında ağ |
| [aa0101181514/tw-legal-rag](https://github.com/aa0101181514/tw-legal-rag) | ~360 | **Bundle + `allowed_citations` whitelist**; `case_history` (temyiz/bozma); “okunmamış aday ≠ otorite”; retrieval-only, LLM yok | Hosted-only korpus; OAuth zorunluluğu; ELv2 kısıtı |
| [afsozer/ipsa-verba](https://github.com/afsozer/ipsa-verba) (eski dayanak) | — | Core/extended profil; `quoteUsable`/`draftUsable`; mevzuat değişiklik haritası; sağlık/ops panosu | 48 araç yüzeyi; AGPL; yüksek rate-limit; 72 GB yerel korpus varsayımı |
| [ayunis-core/ayunis-legal-mcp](https://github.com/ayunis-core/ayunis-legal-mcp) | ~91 | `valid_from`/`valid_to` madde sürümü | Yalnız vektör arama |
| [cyanheads/eur-lex-mcp-server](https://github.com/cyanheads/eur-lex-mcp-server) | ~14 | ELI ilişki grafiği; tipli hata; `outputSchema` | SPARQL canlı yol |
| [lexifina/global-law](https://github.com/lexifina/global-law) | ~2.3k | her madde **tarihli sürüm** (git); “any date” as-of | Ülke/kapsam farklı; büyük monorepo; canlı bağımlılık yok ama tarihli metin bizde yok — hedef veri modeli |
| ABD ticari MCP’ler (binding.law, Hudson, Midpage — BELGE) | — | `asOf` parametresi; `validate_citations` + `verify_quote`; her yanıtta `official_url` + `as_of_date` | Ücretli ABD korpusu |

Yerel rakipler (`docs/RAKIPLER.md`): çoğunluk **canlı fetch + çok araç + kural yok**.
Bizim farklılaştırıcı: **derle → oku + kural motoru + bütçe**. Büro planı bu
avantajı koruyup korealı/tayvanlı “atıf disiplini + zaman + zincir” desenlerini
ekler.

---

## 2. Büro iş akışı (hedef kullanıcı yolculuğu)

Avukat / stajyer / paralegal tipik turu (TAHMİN, sektör pratiği + referans MCP
reçeteleri):

```text
1. OLGU → yapılandırılmış girdiler (rol, tutar, olay_tarihi, talep)
2. SORUN TESPİTİ → hukuk_sor (düğüm + kurallar + eksikler)
3. OTORİTE PAKETİ → ara + derinles → “okunan” madde/karar kimlikleri
4. ATIF DENETİMİ → dogrula (metin / taslak)
5. HESAP → hesapla (süre, eşik, merci, faiz)
6. MEMO / DİLEKÇE → istemci LLM yazar; sunucu yalnızca kaynak paketini verir
```

**Sunucu dilekçe yazmaz** (v1 ve büro v1.x). Yazım istemcide; sunucu
`allowed_citations` + L0/L1 + resmi URL verir (tw-legal-rag deseni).

İki yanıt profili (aynı 5 araç, parametre ile):

| Profil | `mod` / ipucu | Dil | Bütçe varsayılanı |
| --- | --- | --- | --- |
| `vatandas` (mevcut) | yok / `vatandas` | sade Türkçe | 1500 |
| `buro` | `mod=buro` | terim + dayanak yoğun; kısa özet + kimlik listesi | 2000 (üst 4000) |

Profil **yeni araç açmaz**; render ve paketleyici davranışı değişir (ADR-003 güncellemesi gerekir).

---

## 3. Boşluk haritası (öncelik × etki)

| # | Boşluk | Kanıt | Büro etkisi | Öncelik |
| --- | --- | --- | --- | --- |
| G1 | As-of: eski metin yok; değişiklikli maddede `as_of` zorunlu | PLAN-v0.3; `derinles` fail-closed | Yanlış süre/hak hesabı riski | P0 (~ kod) |
| G2 | Temyiz zinciri zayıf | PLAN-v0.3: 1600 BAM başlık → 8 eşleşme | Bozulmuş emsal gösterme | P0 |
| G3 | İçtihat Recall@5 %50,1 | KALITE.md ÖLÇÜLDÜ | Araştırma güveni düşük | P0 |
| G4 | Bundle / whitelist | A4 kodda (`paket` + `PAKET_DISI`) | LLM uydurma atıf | P0 ✅ |
| G5 | Quote-verify | B4 kodda (`alintilar`); FP oranı henüz ölçülmedi | Dilekçe cümle doğruluğu | P1 ~ |
| G6 | Alan: yalnız t/ + s/ | PLAN.md | İş/kira/icra dosyaları kapsam dışı | P1 |
| G7 | Uzman onayı / `teyit_bekliyor` açık | PLAN T-507 | Büro “onaylı” etiketi ister | P1 |
| G8 | RG değişiklik yayılımı uçtan uca değil | PLAN T-401 | Güncellik SLA | P1 |
| G9 | Embedding yok (ADR-004) | bilinçli | Uzun kuyruk recall | P2 (kapı: +5 puan Recall@10) |
| G10 | HTTP/OAuth uzak uç | PLAN-v0.3 Faz 5 | Büro SSO / paylaşılan sunucu | P2 |

---

## 4. Mimari ilkeler (büro katmanı)

1. **İki zaman:** derleme pahalı, sorgu ucuz — bozulmaz.
2. **5 araç sabit; görevler `task`/`mod` ile şişmez** — korean-law’ın
   `legal_research(task=…)` / `legal_analysis(mode=…)` birleştirmesinden ders:
   *bizde zaten 5 araç var*; yeni yetenekler mevcut araçlara alan olarak girer
   (`hukuk_sor.mod`, `dogrula.metin` + `quote`, `derinles.as_of`).
3. **Okunan ≠ listelenen:** `ara` adayları; `derinles` ile açılanlar
   `allowed_citations`’a girer (tw-legal-rag). Paket istemci round-trip’tir;
   HTTP’de sunucu oturumu yoktur (A4).
4. **As-of zorunluluğu:** değişiklik görmüş maddede tarih yoksa cevap
   `PARAMETRE_GUNCEL_DEGIL` / “hangi sürüm?” (AGENTS.md §1.5) — büro modunda
   daha sert: sessiz “güncel metin” yok.
5. **Token:** tool-definition ≤ ~1100 token kapısı (PLAN-v0.3); yanıt
   öncelik sırası korunur; büro modunda `ozet` kısalır, `dayanak` + kimlik
   öne çıkar.
6. **Ölç → değiştir → ölç.** Her faz `bench` + `eval` kapısı olmadan “bitti” olmaz.

---

## 5. Faz planı

### Durum (2026-12-01)

| Dilim | Durum | Not |
| --- | --- | --- |
| A1 as-of fail-closed | ✅ kod | değişiklikli madde + `as_of` yok → hata; `as_of` ile güncel + `DİKKAT` |
| A2 atıf durumları | ✅ | + `PAKET_DISI` / `ICERIK_UYUSMUYOR` |
| A3 `mod=buro` | ✅ | ADR-007 |
| A4 paket round-trip | ✅ | istemci `paket_onceki` ↔ `paket` |
| B4 quote verify | ~ | `dogrula.alintilar` kodda; false-positive oranı henüz ölçülmedi |
| B3 atıf grafiği (okuma) | ~ | `DAYANAN KARARLAR` + `karar_atif` adaptörü var; doluluk/MRR kapısı açık |
| B2 temyiz eşleme | ~ | parser + `ustInceleme` var; BAM eşleşme oranı / bozma cezası zayıf |
| B1 korpus + altın set | ❌ | Recall@5 %50,1 — pipeline + uzman etiket |
| Faz C alanlar | ❌ | iş → kira → icra |
| Faz D RG/HTTP/ops | ❌ | T-401 / T-403 / HTTP kimlik |

### Faz A — Büro güven zemini (P0, mevcut korpus üzerinde) — **tamam**

**A1. As-of ve değişiklik uyarısı (G1)** ✅ (eski metin hâlâ yok; fail-closed)  
- Değişiklik görmüş maddede `as_of` yoksa `PARAMETRE_GUNCEL_DEGIL` (metin dönülmez).  
- `as_of` verilince güncel metin + `DİKKAT` (eski sürüm uydurulmaz; boş değişiklik
  tablosu da belirsiz sayılır).  
- `hesapla` / `hukuk_sor` olay sonrası dayanak için `DİKKAT`.  
- **Kapı:** kabul testleri + tarihsiz parametre = 0.

**A2. Atıf / mülga / durum zenginleştirme** ✅  
- `dogrula`: mülga kanun, mülga madde, bozulmuş BAM (zincir hazır olunca), kapsam dışı.  
- Durum kodları: `DOGRU` / `YOK` / `MULGA` / `MULGA_KANUN` / `KAPSAM` /
  `PAKET_DISI` / `ICERIK_UYUSMUYOR`.  
- **Kapı:** atıf çözümlenebilirliği bench N/N.

**A3. Büro render profili (G4 dil katmanı)** ✅  
- `hukuk_sor.mod = "buro" | "vatandas"`.  
- Büro: kısa sorun + kural tablosu + dayanak kimlikleri + `DERİNLEŞ` listesi;
  vatandaş yol metni kısaltılır veya `derinles`’e bırakılır.  
- **Kapı:** aynı senaryoda büro yanıtı ≤ bütçe; araç tanımı token artışı ≤ %10.

**A4. İstemci turunda araştırma paketi (G4)** ✅  
- HTTP taşıma **stateless**; istemci `paket` round-trip.  
- `dogrula({ metin, paket? })` → `PAKET_DISI`.  
- **Kapı:** e2e — `paket.okunan` dışı kimlik `PAKET_DISI`.

ADR: ADR-003 + ADR-007.

### Faz B — İçtihat güvenilirliği (P0)

**B1. Korpus büyütme + bağımsız altın set (G3)** ❌ kalan  
- Tüketici + SGK odaklı karar hedefi (ör. 3k → 8–10k; TAHMİN kapasite).  
- Recall etiketi mekanik kök örtüşmesinden **hukuki ilgililik** etiketine
  (örneklem + uzman).  
- SGK içtihat altın seti (PLAN T-505).  
- **Kapı:** Recall@5 ≥ %70 ara hedef → sonra %85; nDCG/MRR raporlanır.

**B2. Temyiz zinciri (G2)** ~ kısmi  
- Yargıtay başlığındaki BAM künyesini hedefli çek / eşle.  
- `nihai_durum`, `ust_inceleme` alanları; `dogrula` ve `ara` sıralamasında
  bozulmuş karar cezası.  
- **Kapı:** eşleşme oranı derleme özetine; en az 1 kabul testi.

**B3. Karar → madde atıf grafiği** ~ kısmi (okuma yüzeyi var)  
- `karar_atif` doluluk; `derinles(m:…)` “bu maddeye dayanan kararlar”.  
- Atıf sinyalinin varsayılan sıralamada açılması yalnız ayrı sette MRR düşürmüyorsa
  (PLAN-v0.3 notu: düşürdüyse kapalı kalır).

**B4. Quote verify (G5)** ~ (kod ✅; ölçüm açık)  
- `dogrula({ metin, paket?, alintilar?: [{kimlik, cumle}] })` — cümle, L0 **veya**
  L1 / madde metninde (alanlar ayrı) substring; `ICERIK_UYUSMUYOR` / `PAKET_DISI`.  
- Tarihli madde alıntısı: yalnız güncel metin kontrol + `uyari` disclosure.  
- **Kapı:** fixture testleri; false-positive oranı ölçülür (henüz ölçülmedi → B4 tam ✅ değil).

### Faz C — Alan ve kural genişliği (P1)

Sıra (PLAN.md ile uyumlu, büro talebine göre kaydırılabilir):

1. **İş hukuku** (kıdem/ihbar, fazla mesai, işe iade — parametreli süreler).  
2. **Kira / TBK** (konut kira, tahliye taahhüdü).  
3. **İcra / İİK** (ödeme emri süreleri).  
4. **İdare / Danıştay**, AYM bireysel, HUDOC (P2).

Her alan için zorunlu dilim: ontoloji YAML + kartlar + `kural_parametre` (DB+kod) +
yönlendirme altın seti + ≥15 kural vakası + bench senaryoları. Araç sayısı artmaz.

**C-SGK tamamlayıcılar:** T-506 emeklilik (ayrı ADR); T-507 uzman onayı.

### Faz D — Güncellik, gözlem, dağıtım (P1–P2)

- RG izleyici → kart `eskimis` → yeniden derleme → duman testi → `aktif_surum`
  (T-401).  
- SLA hedefi: mevzuat değişikliğinin kartlara yansıması ≤ 48 saat (PLAN §1).  
- Ops: gecikme, belirsizlik oranı, token p50/p95, eşleşmeyen düğüm (T-403) —
  ham `ozet` loglanmaz.  
- Uzak HTTP + kimlik (PLAN-v0.3 Faz 5); büro için TLS + erişim katmanı zorunlu.  
- Embedding deneyi yalnız kapı geçilirse (ADR-004 + PLAN-v0.3 Faz 4).

---

## 6. Token ve performans bütçesi

| Metrik | Bugün (ÖLÇÜLDÜ) | Büro hedefi |
| --- | --- | --- |
| Araç tanımı | 1065 token (Faz A+B4 alanları; öncesi 885) | ≤ 1100 |
| `hukuk_sor` p50 yanıt | ~708 (fixture) / ~814 (tam korpus) | vatandaş ≤1500; büro ≤2000 |
| İlk tur (tanım+yanıt) | ~1773 (1065+708 fixture) | ≤ 2800 |
| p95 gecikme | ~5 ms fixture / ~22 ms tam | < 100 ms yerel; HTTP ayrı ölçülür |
| Çağrı / soru | 1 (`hukuk_sor`) | 1–3 (sor → derinles → dogrula); 47 araçlı rakip modeli yok |

Tasarruf kaldıraçları (referanslardan):

- Az araç + kısa docstring (bizde var; dayanak/ipsa-verba tersi).  
- L0 liste, L1 talep üzerine (`derinles`) — tw-legal-rag `read_top`.  
- StructuredContent istemciye; modele giden metin kısa etiketli (ADR-003).  
- Tekrarlayan sorumluluk notu oturumda bir kez.

---

## 7. Doğru bilgi akışı (garanti zinciri)

```text
olgu (istemci)
  → yönlendirici (düğüm + güven)
  → kural motoru (tarihli parametre; bugün girdiden)
  → kart L0/L1 (her cümle kimlikli)
  → paketleyici (bütçe)
  → [isteğe bağlı] dogrula / quote
  → istemci LLM (yazım); sunucu üretmez
```

Her halkada hata kodu + sonraki adım: `DUGUM_BULUNAMADI`, `BELIRSIZ_DUGUM`,
`KIMLIK_COZULEMEDI`, `PARAMETRE_GUNCEL_DEGIL`, `BUTCE_COK_KUCUK`, …

Büro ek kontrolleri:

- `onay_durumu` görünür (`uzman_onayli` / `teyit_bekliyor`).  
- Bozulmuş / terk edilmiş içtihat etiketi.  
- As-of damgası her madde çıktısında.

---

## 8. Kabul kriterleri (büro “hazır” tanımı)

Aşağıdakilerin hepsi olmadan “büro üretimi” iddiası yok:

1. Bench: bütçe tüm senaryolar; atıf N/N; p95 < 100 ms (yerel).  
2. Eval: yönlendirme top-1 ≥ %85; Recall@5 ≥ %70 (ara) / %85 (hedef).  
3. As-of: değişiklikli maddede tarihsiz cevap yok.  
4. En az bir temyiz-bozma senaryosu `dogrula`/`ara`da bayraklanıyor.  
5. `mod=buro` ile istemci round-trip `paket` + `dogrula` `PAKET_DISI` e2e yeşil.  
6. Değişmez grep’leri 0 satır (AGENTS.md §3).  
7. Yeni davranış için ADR (en az ADR-003 güncellemesi veya ADR-007).

---

## 9. Uygulama sırası (ajan / PR dilimleri)

Her PR tek amaçlı (AGENTS.md §2.2). Önerilen sıra:

1. **A3** büro render + şema alanı + test (küçük, geriye uyumlu).  
2. **A1** as-of uyarıları (kısmen kodda `zaman.ts` — tamamla).  
3. **A4** paket / allowed_citations.  
4. **A2** dogrula durum kodları hizası.  
5. **B2** temyiz eşleme veri işi + bayrak.  
6. **B1** korpus + altın set (pipeline; uzun).  
7. **B3–B4** atıf grafiği + quote.  
8. **C** alanlar (iş → kira → …).  
9. **D** RG yayılım + HTTP.

Ölçüm komutları değişmez: `pnpm typecheck && pnpm test && node bench/bench.ts`.

---

## 10. Bilinçli kapsam dışı (şimdilik)

- UYAP’a dava gönderimi, ücretli Lexpera/Kazancı entegrasyonu.  
- Sunucu tarafı dilekçe üretimi / sampling.  
- AGPL rakip kodu veya 72 GB korpus varsayımı.  
- Sorgu yolunda embedding (kapı geçilmeden).  
- Kişisel dosya / müvekkil PII saklama (KVKK; ham özet log yok).

---

## 11. Açık ürün soruları (Lead)

1. İlk büro pilot alanı: yalnız tüketici+SGK mi, iş hukuku da mı?  
2. Uzman onay kapasitesi (saat/hafta) ve kim?  
3. Büro dağıtımı: yerel `npx` mi, ofis içi HTTP mu?  
4. `mod=buro` varsayılan mı olacak yoksa opt-in mi?

Bu sorular kapanmadan Faz C’ye tam geçilmez; Faz A–B vatandaş+büro ortak zemini
olarak ilerleyebilir.

---

## 12. Uygulama durumu (2026-12-01)

| Dilim | Durum | Not |
| --- | --- | --- |
| A3 `mod=buro` | **bitti** | render önceliği + stub YOL/HAKLAR |
| A4 paket round-trip + `PAKET_DISI` | **bitti** | istemci `paket_onceki` JSON string |
| A1 `derinles.as_of` + AS_OF uyarısı | **bitti** | tarihli metin yok; açıkça söylenir |
| A2 dogrula durum hizası | **bitti** | `DOGRU` / `PAKET_DISI` / mülga |
| B4 `dogrula.alintilar` | **bitti** | `ICERIK_UYUSMUYOR`; L0/L1 penceresi |
| B2 temyiz eşleme veri işi | **açık** | kod hazır; BAM eşleşme oranı düşük |
| B1 korpus + bağımsız altın set | **açık** | Recall@5 %50,1 → %70 ara hedef |
| B3 atıf grafiği varsayılan sıralama | **açık** | sinyal kapalı (MRR düşüşü) |
| C alan genişliği | **açık** | Lead soruları |
| D RG / HTTP | **açık** | |

**Kalan en yüksek getirili işler (sıra):** B1 korpus+etiket → B2 hedefli BAM çekimi →
tarihli madde metni (global-law deseni, ayrı ADR) → C iş hukuku → D ofis HTTP.

Türk hukuku bağlamsal kapı ve uygulama dilimleri: [`PLAN-TR.md`](PLAN-TR.md) ·
[ADR-008](adr/ADR-008-tr-baglam-kapisi.md). 2026-12-05: bozma cezası +
`odeme_suresi_son` + bedesten `MODE=bam_hedefli` + RG iskeleti bu PR’da.
