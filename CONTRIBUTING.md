# Katkı

Bu proje hukuk bilmeyen birinin sorusuna kaynaklı ve süreleri doğru hesaplanmış bir yanıt
vermeye çalışır. En değerli katkı, yanlış bir yanıtı dayanağıyla birlikte bildirmektir.

## Nereden başlanır

- Yanlış yanıt gördüyseniz "Yanlış veya eksik yanıt" şablonuyla issue açın. Kanun maddesini,
  karar künyesini veya Resmî Gazete sayısını ekleyin. Maintainer fixture yazar; adınız
  `CHANGELOG` teşekkür satırında geçebilir.
- **Kod bilmeden:** [`data/ornekler/`](data/ornekler/README.md) altına vatandaş dilinde tek
  satır soru ekleyin (kişisel veri yok) ve PR açın.
- `good first issue` etiketli işler kod bilgisi az olanlar için ayrıldı. Çoğu ontolojiye
  (`packages/ontology/*.yaml`) örnek cümle veya kart eklemekten ibarettir.
- **İlk PR:** [`docs/evidence/good-first-issues.md`](docs/evidence/good-first-issues.md)
  (15 madde) listesinden birini seçin veya `Good first issue` şablonunu kullanın.
- Avukat veya hukuk öğrencisiyseniz: `[teyit bekliyor]` etiketli kural parametrelerini ve
  kartları gözden geçirmek en büyük eksiğimiz.

Davranış: [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md). Destek: [`SUPPORT.md`](SUPPORT.md).
Yönetişim: [`GOVERNANCE.md`](GOVERNANCE.md).
Klinik / katkı günü taslağı (dış mesaj sahip onayıyla):
[`docs/evidence/clinic-call.md`](docs/evidence/clinic-call.md).
`[teyit bekliyor]` listesi: [`docs/evidence/teyit-bekleyenler.md`](docs/evidence/teyit-bekleyenler.md).

## Geliştirme

```bash
pnpm install
node packages/mcp-server/test/make-fixture.ts data/build/fixture.db
pnpm check          # typecheck + node testleri + kabul testi
```

Python hattının testleri:

```bash
uv run --no-project --with pytest python -m pytest -c pipeline/test/pytest.ini pipeline/test
```

## Kurallar

- Sorgu yolunda üretken model yoktur ve olmayacak. Yanıtlar korpus ve kural motorundan gelir.
- Her iddia çözümlenebilir bir kimlik taşır (`m:6502/11`, `k:ygt-3hd-...`). Kimliksiz cümle
  eklemeyin.
- Süre, eşik ve parasal sınırlar `packages/rules/src/parametreler.ts` içinde, kaynak bağlantısı ve
  geçerlilik aralığıyla tutulur. Kaynaksız değer kabul edilmez.
- Kişisel veri, gerçek vaka belgesi, TC kimlik no, adres commit etmeyin. Test için uydurma
  vaka yazın.
- Kaynak sitelere istek hızı saniyede birdir ([ADR-001](docs/adr/ADR-001-kaynak-erisim.md)).

Ayrıntılı agent ve mimari kuralları: [`AGENTS.md`](AGENTS.md), [`docs/adr/`](docs/adr/).
