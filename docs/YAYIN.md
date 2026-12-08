# Yayın süreci

Yayın GitHub sürümünden başlar. Sürüm yayımlanınca [`yayin.yml`](../.github/workflows/yayin.yml)
aynı etiketten şunları yapar:

1. Etiket, `package.json` ve `server.json` sürümlerinin aynı olduğunu denetler.
2. Fixture ile tip denetimi ve testleri, sürüme eklenen gerçek korpusla kabul testini koşar.
3. `scripts/build-npm.ts` ile paketi derler (korpus bütünlük kapısı `yayin` profiliyle).
4. npm'e provenance ile yayımlar (trusted publishing, token yok).
5. `.mcpb` paketini derleyip sürüme ekler.
6. `server.json` kaydını MCP Registry'ye yayımlar (GitHub OIDC).

Korpus CI'da derlenmez: kaynak sitelere 1 istek/sn ile erişiyoruz (ADR-001) ve tam toplama
saatler sürer. Korpus yerelde derlenir, sürüme `hukuk.db.gz` olarak eklenir; iş akışı onu indirir
ve SHA-256 özetini iş özetine yazar.

## Bir kerelik kurulum

- **npm trusted publisher:** npmjs.com → `hukuk-mcp` → Settings → Trusted Publisher → GitHub
  Actions. Organization/user `ihsansoycelik`, repository `hukuk-mcp`, workflow `yayin.yml`.
  Ardından aynı sayfada token ile yayımlamayı kapatmak önerilir.
- **Codex inceleme (isteğe bağlı):** Settings → Secrets and variables → Actions → `OPENAI_API_KEY`.
  Sır yoksa `codex-inceleme.yml` hiçbir şey yapmaz.
- **Etiket:** `korpus` etiketi `korpus-izle.yml` tarafından açılan issue'lar içindir.

## Her sürümde

```bash
# 1) Korpusu yenile ve doğrula
pnpm collect:kararlar          # kararlar, saniyede 1 istek
pnpm build:data                # data/build/hukuk.db
pnpm check:korpus --profil yayin data/build/hukuk.db
pnpm check                     # typecheck, testler, kabul testi

# 2) Sürüm numarasını üç yerde artır: package.json, server.json (.version ve
#    .packages[].version), .claude-plugin/plugin.json. CHANGELOG.md'de
#    "Yayımlanmamış" bölümünü yeni sürüm başlığına taşı.
git commit -am "release: vX.Y.Z"
git tag vX.Y.Z && git push origin main vX.Y.Z

# 3) Taslak sürüm aç, korpusu ekle, sonra yayımla (yayımlama iş akışını başlatır)
gzip -kf data/build/hukuk.db
gh release create vX.Y.Z data/build/hukuk.db.gz --draft --title vX.Y.Z --notes "Korpus: <tarih>. Değişiklikler: CHANGELOG.md"
gh release edit vX.Y.Z --draft=false
```

İş akışı geçici bir nedenle düşerse (ağ, npm kesintisi) Actions sekmesinden **Re-run failed jobs**
deyin. Hata koddaysa yeniden koşmak aynı commit'i kullanır: düzeltip yama sürümü çıkarın. npm
aynı sürümü ikinci kez kabul etmez.
