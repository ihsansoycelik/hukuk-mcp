# Yayın süreci

Bu projede GitHub Actions kullanılmıyor. Yayın yerelde, elle yapılır. Kontroller de yerelde koşar
(`pnpm check`).

Korpus yerelde derlenir: kaynak sitelere 1 istek/sn ile erişiyoruz (ADR-001) ve tam toplama saatler
sürer. Derlenen `data/build/hukuk.db` git'e girmez, sürüme `hukuk.db.gz` olarak eklenir.

## Aylık 0.3.x ritmi (PLAN-GRANT Faz 3)

Hedef: ayda en az bir yama/minor (`0.3.x`). CHANGELOG’da “ne değişti, hangi karar eklendi”
yazılır. Yayın yoksa bile `docs/evidence/metrics-YYYY-MM.md` güncellenir.

```bash
# Sürüm numarası (dört manifest): package.json, server.json, plugin, mcpb
node scripts/bump-version.ts 0.3.0
# sonra CHANGELOG Unreleased → [0.3.0] - YYYY-MM-DD
```

## Her sürümde

```bash
# 1) Korpusu yenile ve doğrula
pnpm collect:kararlar          # kararlar, saniyede 1 istek
pnpm build:data                # data/build/hukuk.db ve atıf grafiği
pnpm check:korpus --profil yayin data/build/hukuk.db
pnpm check                     # typecheck, testler, kabul testi

# 2) Sürüm: node scripts/bump-version.ts X.Y.Z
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
