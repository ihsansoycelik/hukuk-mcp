# Yayın süreci

Bu projede GitHub Actions kullanılmıyor. Yayın yerelde, elle yapılır. Kontroller de yerelde koşar
(`pnpm check`).

Korpus yerelde derlenir: kaynak sitelere 1 istek/sn ile erişiyoruz (ADR-001) ve tam toplama saatler
sürer. Derlenen `data/build/hukuk.db` git'e girmez, sürüme `hukuk.db.gz` olarak eklenir.

## Her sürümde

```bash
# 1) Korpusu yenile ve doğrula
pnpm collect:kararlar          # kararlar, saniyede 1 istek
pnpm build:data                # data/build/hukuk.db ve atıf grafiği
pnpm check:korpus --profil yayin data/build/hukuk.db
pnpm check                     # typecheck, testler, kabul testi

# 2) Sürüm numarasını dört yerde artır: package.json, server.json (.version ve
#    .packages[].version), .claude-plugin/plugin.json, mcpb/manifest.json.
#    CHANGELOG.md'de "Yayımlanmamış" bölümünü yeni sürüm başlığına taşı.
git commit -am "release: vX.Y.Z"
git tag vX.Y.Z && git push origin main vX.Y.Z

# 3) npm paketini derle (korpus bütünlük kapısı çalışır) ve yayımla
pnpm build:npm
(cd dist-npm && npm publish)

# 4) Claude Desktop paketi
npx -y @anthropic-ai/mcpb pack dist-npm hukuk-mcp.mcpb

# 5) GitHub sürümü: korpus ve .mcpb eklenir
gzip -kf data/build/hukuk.db
gh release create vX.Y.Z data/build/hukuk.db.gz hukuk-mcp.mcpb --title vX.Y.Z --notes "Korpus: <tarih>. Değişiklikler: CHANGELOG.md"
```

MCP Registry kaydı `server.json` ile yapılır (`mcp-publisher publish`). npm aynı sürümü ikinci kez
kabul etmez: yayın yarıda kalırsa düzeltip yama sürümü çıkarın.

Korpus yaşını ve Resmî Gazete değişikliklerini elle izlemek gerekir: sürüm öncesinde
`pnpm check:korpus` çalıştırın.
