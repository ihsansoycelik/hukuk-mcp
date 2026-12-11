# hukuk-mcp — grant ve profesyonel OSS olgunluk planı

> Tarih: 2026-12-11 (sıra güncellemesi; boşluk analizi çekirdeği 2026-12-09). Sahibi: Lead + ürün.
> Bu belge `PLAN-OSS.md` (keşif + dağıtım) üstüne **fon / kredi programı yeterliliği**
> katmanını koyar. **Hazır başvuru metni ve form alanları:** [`BASVURU.md`](BASVURU.md)
> (Codex for OSS + serbest metin). Bu dosya strateji, boşluk, faz ve çoklu program haritasıdır;
> `BASVURU.md` gönderim anındaki kanıt paketidir. Sayılar ÖLÇÜLDÜ / BELGE / TAHMİN ile
> etiketlenir. Program koşulları değişebilir; başvuru öncesi resmi sayfa yeniden okunur.
> Kanıt klasörü: [`evidence/`](evidence/).

## 0. Tez (tek cümle)

hukuk-mcp teknik olarak “ciddi MCP” görünüyor; grant programları ise **ekosistem sinyali**
(indirme, bağımlılık, dış katkı, kritik altyapı, ölçülmüş etki) arıyor. Önce profesyonel
açık kaynak yüzeyi + çekim, sonra başvuru; metriği şişirmek programların açıkça red
gerekçesidir.

## 0b. Uygulama sırası (2026-12-11) — kapılar

Öncelik: portföyde başvurulabilir tek proje. Hedef sırası (değiştirme):

1. **Codex for OSS** (hemen, dürüst sayılarla) → reddedilirse ~8 hafta sonra yeni sayılarla tekrar
2. **Claude for OSS takdir** (G1 / keşif sonrası)
3. **Mozilla / NLnet nakit** (pilot kanıtı ile; NLnet ajan payı nedeniyle sahip kararı)
4. **Claude sayısal kapı** (20 dış katkıcı, 12 ay)

| Faz | Odak | Çıkış kapısı | Kanıt |
| --- | --- | --- | --- |
| **1** Codex başvurusu | About, EN README, evidence, form | Form gönderildi + tarih `evidence/applications.md` | `BASVURU` §1 |
| **2** Keşif / dağıtım | Dizinler, demo 30 sn, EN+TR yazı, tek paylaşım | 4 hafta: npm ≥ 2k, ★ ≥ 50 (hedef, TAHMİN) | `evidence/listings.md` |
| **3** Kalite borcu | Recall@5 %50→%85; `y:`; sürüm ritmi; SECURITY | KALITE tüm kapılar yeşil | `evidence/kalite-ozet-*.md` |
| **4** Dış katkıcı | 15 GFI, `data/ornekler`, klinik çağrı, all-contributors | hf 8 ≥5, hf 24 ≥12, hf 52 ≥20 dış PR | `good-first-issues.md` |
| **5** Kapsam | kira → 4857 → İİK (yalnız Faz 3 yeşilse) | Alan başına ADR + bench | ADR |
| **6** Nakit paket | Mozilla / NLnet / GH Secure Fund | Pilot + dosya | `applications.md` |
| **7** Claude OSS | Takdir (~hf 8); sayısal (20 katkı) | Gönderim kaydı | `GRANT-NARRATIVE.md` |

**G0 (profesyonel yüzey) tamam** (2026-12): CoC, GOVERNANCE, FUNDING, ROADMAP, SUPPORT,
issue şablonları, GRANT-NARRATIVE. Açık sahip işleri: criticality yerelde, GFI’ları GitHub’da
açmak, 30 sn demo kaydı, dizin formları, Codex form gönderimi.

Kime yarar: vatandaş / avukat / öğrenci / legal-tech — `npx -y hukuk-mcp`; ajan geliştiriciler
için halüsinasyonsuz, kimliği çözülebilir atıf örneği.

## 1. Ne “kazanılabilir”? — program türleri

AI şirketlerinin çoğu “grant” diye **nakit proje hibesi** değil, **abone/kredi** verir.
Hedefi karıştırmamak için üç kova:

| Kova | Ne gelir | Tipik kaynak | hukuk-mcp için |
| --- | --- | --- | --- |
| **A. Maintainer aboneliği** | 6 ay Claude Ultra / ChatGPT Pro+Codex | Anthropic Claude for OSS; OpenAI Codex for OSS | Bakım hızı; nakit değil |
| **B. API / otomasyon kredisi** | API kredisi (ör. ≤ $25k) | OpenAI Codex Open Source Fund | PR inceleme, release otomasyonu; sorgu yolunda LLM yok kuralına dokunmaz |
| **C. Nakit / program hibesi** | Gerçek para + mentörlük | Mozilla Human-Scale AI; (kısmen) Google Patch Rewards / Alpha-Omega; NLnet (AI çoğu fon dışında) | Civic/legal altyapı anlatısı + çalışan ürün gerekir |

**Bu plandaki öncelik sırası:** A+B için eşiğe yaklaş → paralel C’ye (Mozilla vb.) başvuru
paketi hazırla. Gemini tarafında eşdeğer “Claude/Codex for OSS” yoktur; Google yolu
çoğunlukla güvenlik (Patch Rewards, Alpha-Omega) veya web-AI fonlarıdır — hukuk-mcp’nin
çekirdeği “tarayıcıda LLM” olmadığı için Chrome Web AI Fund **ikincil**.

Resmi girişler (BELGE; tarih 2026-12-09):

- Anthropic: <https://claude.com/contact-sales/claude-for-oss>
- OpenAI Codex for OSS: <https://developers.openai.com/community/codex-for-oss>
- OpenAI Codex Fund formu: <https://openai.com/form/codex-open-source-fund/>
- Mozilla Human-Scale AI: <https://www.mozillafoundation.org/en/what-we-do/grantmaking/incubator/human-scale-ai/>
- Google OSS programları: <https://opensource.google/programs-and-services>

## 2. Bugünkü durum (boşluk analizi)

Ölçüm anı: **2026-12-11** (önceki tablo 2026-12-09). Kaynak: GitHub API + npm downloads API + depo dosyaları (ÖLÇÜLDÜ). Aylık kopya: [`evidence/metrics-2026-12.md`](evidence/metrics-2026-12.md).

| Sinyal | Bugün | Anthropic eşiği (ör.) | OpenAI sinyali | Boşluk |
| --- | --- | --- | --- | --- |
| GitHub ★ / fork | **0 / 0** (ÖLÇÜLDÜ) | resmi sayfada ★ eşiği yok (BELGE: [claude for oss](https://claude.com/contact-sales/claude-for-oss)); ekosistem etkisi anlatılır | “widely used” (BELGE: [Codex for OSS](https://developers.openai.com/community/codex-for-oss)) | Keşif sıfır |
| npm indirme | **560 / 30g** (ÖLÇÜLDÜ) | **200.000** / ay birleşik (BELGE: aynı Anthropic sayfa) | kullanım (BELGE: Codex for OSS) | ~350× aylık |
| Dependent repos / packages | ~0 (TAHMİN; MCP runtime, kütüphane değil) | 500 repo **veya** 100 paket (BELGE: Anthropic) | ecosystem importance (BELGE: Codex for OSS) | Yok |
| Dış katkıda bulunan (merged PR, 12 ay) | **0 gerçek dış** (ÖLÇÜLDÜ; cursoragent/bot + sahip) | **20 unique external** (BELGE: Anthropic) | active maintenance (BELGE: Codex for OSS) | 0 → 20 |
| OpenSSF Criticality Score | koşu başarısız; skor yok (`evidence/criticality-2026-12.txt`) | **≥ 0.4** (BELGE: Anthropic) | — | Lead yerelde yeniden dener |
| OpenSSF Scorecard | Actions kaldırıldı; skor otomatik yenilenmiyor (ÖLÇÜLDÜ: workflow yok) | kritiklik ≠ scorecard (BELGE: Anthropic kritiklik der) | güvenlik sinyali (TAHMİN) | Elle veya CI geri gelirse |
| Lisans | kod MIT; korpus [`DATA-LICENSE.md`](../DATA-LICENSE.md) (BELGE) | OSI-onaylı lisans zorunlu (BELGE: Anthropic şartları özeti) | public/open-source repo (BELGE: [Codex for OSS](https://developers.openai.com/community/codex-for-oss)) | ✅ kod; korpus ayrı |
| SECURITY.md / lockfile | var; yayın yerelde ([YAYIN.md](YAYIN.md)); provenance notu eklendi (ÖLÇÜLDÜ) | — | Codex Security adayı (TAHMİN) | ✅ yüzey; otomasyon zayıf |
| CODE_OF_CONDUCT / GOVERNANCE / FUNDING | **var** (G0, ÖLÇÜLDÜ) | başvuru kalitesi (TAHMİN) | maintainer maturity (TAHMİN) | ✅ |
| Yaş | ~15 gün (ilk commit 2026-11-26) (ÖLÇÜLDÜ) | GitHub hesap ≥2 yıl, kişi (BELGE: Anthropic şart özeti) | rolling review (BELGE: Codex for OSS) | Proje genç; hesap yaşı ayrı |
| Teknik kalite kapıları | yönlendirme/atıf/bütçe/p95 ✅; Recall@5 ❌ (ÖLÇÜLDÜ: KALITE) | “önemli altyapı” hikâyesi (TAHMİN) | — | Faz 3 / PLAN-OSS |
| Başvuru paketi | [`BASVURU.md`](BASVURU.md) + `evidence/applications.md` (ÖLÇÜLDÜ) | form + EN metin (BELGE: Anthropic ≤500 kelime) | Codex formu doldurulabilir (BELGE: BASVURU §1) | **Gönderim Lead** |

**Sonuç:** Sayısal maintainer track’e **hemen başvuru zayıf**. Gerçekçi yollar:

1. **Ekosistem etkisi (discretionary)** — “Türk hukuku için deterministik, LLM’siz, atıflı MCP altyapısı; vatandaş erişimi + ajan ekosistemi.” Kanıt: Glama, MCP Registry, bench, ADR, gizlilik.
2. **12–24 haftalık çekim + profesyonelleşme** → bir eşiği (özellikle dış katkı veya indirme) geçip yeniden başvur.
3. **Mozilla / civic AI** — nakit; “çalışan teknoloji + topluluk kontrolü” anlatısı hukuk-mcp’ye uyumlu (BELGE: Human-Scale AI 2026 çağrısı, son başvuru 20 Kasım 2026 PT — **bu çağrı için pencere kapanmış olabilir**; bir sonraki kohortu izle).

## 3. Konumlandırma (başvuru anlatısı)

Grant incelemesi “bir Türkçe chatbot” aramaz. Anlatı şu omurga üzerinde olmalı:

1. **Sorgu yolunda üretken LLM yok** — model halüsinasyonunu ürün yüzeyi yapmaz; korpus + kural.
2. **Her hukuki cümle çözümlenebilir kimlik** — `[m:…]`, `[k:…]`; bench’te atıf çözümü N/N.
3. **Çevrimdışı / gizlilik** — soru dışarı gitmez; telemetri yok.
4. **MCP standart yüzeyi** — Claude / Cursor / VS Code / Codex ile `npx -y hukuk-mcp`.
5. **Ölçülmüş kalite** — yönlendirme, bütçe, gecikme kapıları; eksik Recall dürüstçe yazılı.
6. **Yerel dil / hukuk egemenliği** — global modellerin zayıf kaldığı kamusal hukuk erişimi.

Bu omurga Anthropic’in “quietly depends on” diline, OpenAI’nin “ecosystem importance”
diline ve Mozilla’nın “human-scale / community” diline aynı anda oturur. **Uydurma
yıldız / bot indirme / sahte PR** Anthropic şartlarında açıkça cezalandırılır
(BELGE: program şartları / üçüncü taraf özetleri; başvuru öncesi resmi metni yeniden oku).

## 4. Profesyonel OSS yüzeyi (Faz G0 — 1–2 haftalık iş)

Amaç: incelemeci ilk 90 saniyede “bakımlı kamu malı” görsün. PLAN-OSS’taki teknik
kapılara ek **yönetişim + keşif** listesi:

| # | İş | Çıktı | Kapı |
| --- | --- | --- | --- |
| G0.1 | Contributor Covenant `CODE_OF_CONDUCT.md` | davranış kuralları + iletişim | [x] Dosya + README link |
| G0.2 | `GOVERNANCE.md` | tek maintainer → ileride triage rolleri; karar ADR’de | [x] Dosya |
| G0.3 | `.github/FUNDING.yml` | GitHub Sponsors (hesap açılınca düğme) | [x] Dosya |
| G0.4 | `docs/ROADMAP.md` | 90 günlük kamu yol haritası | [x] EN + TR |
| G0.5 | `SUPPORT.md` + issue şablonu / GFI listesi | `good first issue` şablon + `docs/evidence/good-first-issues.md` | [x] şablon; etiketleri GitHub’da Lead açar |
| G0.6 | CHANGELOG disiplini + semver | her npm sürümünde kullanıcıya görünür not | [x] YAYIN.md zaten zorunlu kılıyor |
| G0.7 | Tek sayfalık EN “Why this matters” | `docs/GRANT-NARRATIVE.md` | [x] |
| G0.8 | Görünür demo kanıtı | 30 sn kayıt + `docs/demo.svg` | README üstü — [ ] kayıt; SVG mevcut |
| G0.9 | Criticality ölçümü | `docs/evidence/criticality-notes.md` | [~] yöntem yazıldı; skor Lead yerelde |
| G0.10 | Bağımlılık grafiği dürüstlüğü | MCP runtime anlatısı | [x] evidence/README + GRANT-NARRATIVE |
| G0.11 | `BASVURU.md` ile senkron | metrik tablosu | [x] evidence/metrics-2026-12.md |

**Bilinçli dışarıda (G0):** kurumsal site yeniden yazımı, logo yarışması, kapsamı kira/iş’e
şişirme (PLAN-TR P0 yeşil olmadan).

## 5. Çekim planı (Faz G1 — ölçülebilir büyüme)

Hedef: **sahte olmayan** sinyaller. Öncelik sırası (etki / çaba):

### 5.1 Dış katkı (Anthropic “20 unique external” en yakın sayısal kapı)

- `good first issue`: ontoloji örnek cümleleri, kart çevirisi, `[teyit bekliyor]` incelemesi
  (CONTRIBUTING zaten bunu söylüyor).
- Hukuk fakültesi / baro klinik / legal-tech topluluklarına **tek sayfalık katkı çağrısı**.
- Hackathon / MCP showcase: “yanlış yanıt issue = katkı”.
- Maintainer yanıt SLA: issue’ya 72 saat içinde ilk yanıt (GOVERNANCE’de yaz).

**Kapı:** 12 ayda ≥ 20 farklı GitHub kullanıcısının **merged** PR’ı (bot ve sahip hariç).
Ara hedef: 4 haftada ≥ 5 dış merged PR (ÖLÇÜLECEK).

### 5.2 Keşif ve indirme (200k uzak; önce “anılır” hale gel)

- MCP Registry + Glama + Awesome MCP listeleri + Claude/Cursor dizinleri (PAYLASIM / ADR-006).
- Türkçe + İngilizce kısa demo (Twitter/X, LinkedIn, HN “Show HN”, r/LocalLLaMA, r/mcp — TAHMİN kanal).
- Üniversite / STK blog yazısı: “LLM’siz hukuk aracı neden?”.
- npm: sürüm ritmi (korpus yenileme) indirmeyi doğal artırır; **CI indirme botu yok**.

**Kapı (ara):** aylık npm ≥ 5.000 (TAHMİN-eşik, başvuru hikâyesi için); uzun vadede 200k
yalnız viral MCP / kurumsal dağıtım ile (TAHMİN).

### 5.3 “Widely used” kanıt dosyası

Başvuru ekine konacak tek klasör: `docs/evidence/` (kişisel veri yok):

- Glama / MCP Registry ekran görüntüsü veya URL
- Bench özeti (`bench/report.md` satırları)
- En az 3 bağımsız kullanım kanıtı (issue, blog, kurum içi not — izinli)
- Scorecard / Criticality çıktısı
- npm download grafiği (tarihli)

### 5.4 OpenSSF Criticality

Criticality skoru çoğunlukla commit ritmi, contributor, issue, bağımlılık, org sinyallerinden
gelir. G1’deki dış katkı + düzenli sürüm bunu **dolaylı** yükseltir; skoru kovalamak için
sahte aktivite üretme.

## 6. Program bazlı başvuru paketi

### 6.1 Anthropic — Claude for Open Source (Kova A)

| Öğe | Plan |
| --- | --- |
| Ne alınır | 6 ay Claude Ultra (BELGE: [claude for oss](https://claude.com/contact-sales/claude-for-oss)) |
| En erken ne zaman | G0 bitti + en az bir discretionary kanıt dosyası; veya 20 dış katkı / Criticality ≥0.4 |
| Başvuru metni | §7.1 (≤500 kelime İngilizce) |
| Risk | Cap (10k alıcı); genç proje “trivial” sayılabilir |
| Yasak | Download/star manipülasyonu |

### 6.2 OpenAI — Codex for OSS + Codex Fund (Kova A+B)

| Öğe | Plan |
| --- | --- |
| Ne alınır | 6 ay ChatGPT Pro+Codex; koşullu Codex Security; Fund ile API kredisi (≤ $25k, BELGE: [Codex for OSS](https://developers.openai.com/community/codex-for-oss), [Fund](https://openai.com/form/codex-open-source-fund/)) |
| Form alanları | [`BASVURU.md`](BASVURU.md) §1 — serbest metin **yok**; README + About + bakım kanıtı kritik |
| Uyum | Yerel yayın + `pnpm check`; Actions yok — krediyi **yerel/PR Codex incelemesine** bağla |
| Ne **kullanılmaz** | Sorgu yolunda OpenAI çağrısı (değişmez 1) |
| Başvuru vurgusu | Deterministik legal MCP + gizlilik + ölçülmüş kapılar + maintainer Codex kullanımı |
| Ne zaman | `BASVURU.md` kontrol listesi yeşil; Fund için kredi harcama maddeleri hazır |

**Önerilen kredi kullanımı (sunucuya LLM sokmadan):**

1. PR / güvenlik incelemesi (Codex CLI veya IDE; isteğe bağlı ileride CI)
2. Altın set / yanlış-yanıt triage taslakları (insan onaylı)
3. İngilizce docs ve contributor onboarding
4. Korpus dışı: release note, SBOM, bağımlılık denetimi

### 6.3 Google / Gemini (Kova A zayıf, güvenlik yan yolu)

| Öğe | Plan |
| --- | --- |
| Claude/Codex eşdeğeri | Yok (BELGE: Gemini kredileri çoğunlukla AI Pro/Ultra aboneliğine bağlı) |
| Uygun yollar | Patch Rewards (güvenlik iyileştirmesi); Alpha-Omega / OpenSSF maintainer güvenliği; Sec-Gemini interest form (izle) |
| Web AI Fund | Düşük uyum (in-browser LLM odaklı) — başvurma |
| Ne yapılır | Scorecard notlarını yükselt; güvenlik tadilatı Patch Rewards kapsamına girerse dosyala |

### 6.4 Mozilla Human-Scale AI / Democracy×AI tipi (Kova C — nakit)

| Öğe | Plan |
| --- | --- |
| Uyum | Yerel, topluluk-odaklı, çalışan teknoloji, insan denetimi — yüksek |
| Koşul | “Working technology” + AI’nin çözümün parçası olması (Mozilla AI tanımı geniş; retrieval/ML de AI sayılabilir — BELGE FAQ) |
| Risk | Kohort takvimi; bir çağrı kaçırıldıysa sonrakini bekle |
| Hazırlık | Kullanıcı/pilot kanıtı (baro kliniği, tüketici derneği, hukuk kliniği); topluluk yönetişimi (G0.2) |

### 6.5 Yan / tamamlayıcı

- **NLnet Restack:** AI çoğu zaman kapsam dışı — yalnız güvenlik/tedarik zinciri parçası ayrılırsa düşün.
- **Sovereign Tech Fund:** “temel teknoloji” odaklı; kullanıcı MCP’si zayıf uyum (TAHMİN).
- **Üniversite / bakanlık / baro işbirliği:** grant değil ama OpenAI/Anthropic “ecosystem” kanıtı.

## 7. Başvuru metni — kaynak ve uzantılar

**Canonical EN metin:** [`GRANT-NARRATIVE.md`](GRANT-NARRATIVE.md). Codex formu için
[`BASVURU.md`](BASVURU.md) §1; demo §3; dizin §4. `BASVURU` §2 yalnızca
`GRANT-NARRATIVE`’e yönlendirir. Omurga ekleri:

### 7.1 Anthropic discretionary (≤500 words)

- `BASVURU.md` §2 +: MCP + Claude Code plugin / `.mcpb`; “quietly depends on” = TR legal
  tool-use for agents without inventing statute numbers.
- Proof: npm, Registry, Glama, benches, MIT code + corpus per DATA-LICENSE.md, SECURITY.md (provenance/Actions iddiası yok).
- Ask: Ultra for maintainer velocity — **not** in-server legal generation.

### 7.2 OpenAI Codex Fund

- Credits → PR review, security, docs, eval triage; **never** query-path generation.
- Impact: citizen-facing TR legal MCP + auditable citations.

### 7.3 Mozilla (nakit)

- Product-community fit: consumer + SGK; citizens not lawyers.
- Human judgment: expert `teyit` gate; no fake certainty.
- Open: MIT-licensed pipeline code; corpus licensing per DATA-LICENSE.md; rate-limited collection (ADR-001).
- 12-month outcomes: Recall@5 gate, external contributors, clinic pilot.

## 8. Fazlar ve kapılar (özet takvim)

Takvim **hafta sayısı**; takvim günü tahmini değil. Kapı geçilmeden sonraki faza “bitti” denmez.

| Faz | Odak | Çıkış kapısı |
| --- | --- | --- |
| **G0** Profesyonel yüzey | CoC, Governance, Funding, ROADMAP, evidence/, demo; `BASVURU` senkron | PR birleşti; README’den 3 tıkla her şey |
| **G0b** İlk A/B gönderimi | Codex for OSS (`BASVURU` §1); Claude discretionary (`BASVURU` §2 uzatılmış) | Form gönderildi; takip issue |
| **G1a** İlk dış katkı | 5 merged external PR; 10 `good first issue` | Metrik tablosu güncellendi |
| **G1b** Keşif | `BASVURU` §4 dizinleri + demo §3; npm ≥ 5k/ay (ara) | evidence/ dolu |
| **G2** Kalite × güven | PLAN-OSS Recall ara hedef; güvenlik yüzeyi | KALITE güncel |
| **G3** Nakit / pilot | Klinik veya STK pilotu; Mozilla (veya eşdeğer) dosyası | Pilot raporu (anonim metrik) |
| **G4** Eşik yenileme | 20 dış katkı veya Criticality ≥0.4 veya indirme sıçraması | Sayısal track’e ikinci başvuru |

Mevcut ürün fazlarıyla bağ:

- G0 || PLAN-OSS Faz 0 artıkları (README ölçüm otomasyonu)
- G2 || PLAN-OSS Faz 1–2 + PLAN-TR
- G3 || PLAN-BURO yalnızca pilot ihtiyacı varsa; araç sayısı 5 kalır

## 9. Ölçüm panosu (aylık)

Her ay `docs/PLAN-GRANT.md` altına veya `docs/evidence/metrics-YYYY-MM.md` dosyasına:

| Metrik | Kaynak | Bu ay |
| --- | --- | --- |
| ★ / fork / açık issue | GitHub API | |
| npm downloads (30g) | npm API | |
| Unique external merged PR (12ay) | `gh` + elle bot ayıklama | |
| Criticality | OpenSSF criticality_score | |
| Scorecard (opsiyonel) | elle / tool | |
| Glama / Registry durum | URL | |
| Başvuru durumu | A/B/C | |

Sayıyı “hedefe yaklaştık” diye yuvarlama; ÖLÇÜLDÜ etiketi zorunlu.

## 10. Bilinçli dışarıda / kırmızı çizgiler

- Sorgu yoluna LLM ekleyerek “AI grant’e daha çok uyar” yapmak — **yasak** (değişmez 1).
- Star/download/PR şişirme — program red + itibar kaybı.
- AGPL rakip kodu — ADR-001 / RAKİPLER.
- Ham korpus veya kişisel vaka commit’i.
- “Grant aldık” iddiası olmadan ölçüm uydurma; alınca bile nakit/kredi ayrımını dürüst yaz.
- Tek PR’da G0 + Recall + yeni hukuk alanı — hayır; en küçük değişiklik kuralı.

## 11. Sıradaki somut işler

1. ~~G0 dosyaları~~ (CoC, Governance, Funding, ROADMAP, SUPPORT, GRANT-NARRATIVE, evidence/)
2. ~~Uygulama sırası + evidence (applications, listings, kalite özeti, 15 GFI, `data/ornekler`)~~
3. ~~Faz 2–3 ajan dilimi: konut tetikleyici, `y:` ADR-009, override, Docker/Smithery stub,
   klinik çağrı, teyit listesi, bump-version~~ (bu dilim)
4. Criticality skorunu Lead yerelde ölçüp `docs/evidence/criticality-YYYY-MM.txt` ekle
5. `good-first-issues.md` (15) maddelerini GitHub Issues olarak aç + etiketle
6. Lead: **Codex for OSS** gönder → tarihi `evidence/applications.md` yaz
7. Demo 30 sn (`BASVURU.md` §3) + dizin form Submit (`listing-forms.md`)
8. Anthropic Claude for OSS (takdir) — Faz 2–3 sonrası; `GRANT-NARRATIVE.md`
9. Mozilla / NLnet / GH Secure Fund — sahip kararları (§0b Faz 6); NLnet’te ajan payı uyarısı
10. Recall@5 için ham korpus + bağımsız etiket (Faz 3 kapısı; bu ortamda engelli)

## 12. Başarı tanımı

Bu plan “bir günde grant” vaat etmez. Başarı:

- **Kısa:** G0 tamam; Codex başvurusu dürüst kanıtla gönderilmiş; en az 5 dış katkı.
- **Orta:** En az bir A veya B programından abonelik/kredi; npm ve katkı eğrisi yukarı.
- **Uzun:** Sayısal Anthropic eşiği **veya** nakit civic hibe **veya** ölçülmüş kurumsal pilot — üçünden biri, uydurma metrik olmadan.

## 13. Sahip kararları (ajan yapamaz)

- Codex formunu göndermek (paket hazır).
- Dış mesajlar: klinik / dernek / fakülte katkı çağrısı.
- NLnet’e başvurulup başvurulmayacağı (commit geçmişinde ajan payı).
- Profil README sabitleme (`ihsansoycelik/ihsansoycelik`).
- GitHub Topics ince ayarı (`turkish`, `law`, `typescript` isteğe bağlı).
