# Demo paylaşımı — geçici tünel ve kalıcı alt alan adı

> ADR-006’nın operasyon notu. Demo ürün değil; kurulumsuz deneme yüzeyidir.
> Listeye alınmaz: `DEMO_TOKEN` yolda, `noindex`, dışarıdan bağlantı yok.

## Önkoşullar

```bash
pnpm install
node --no-warnings packages/mcp-server/test/make-fixture.ts data/build/fixture.db
# veya gerçek korpus: data/build/hukuk.db
export HUKUK_DB=data/build/fixture.db   # / hukuk.db
export DEMO_TOKEN=$(openssl rand -base64 24 | tr '+/' '-_' | tr -d '=')   # 16–64: [A-Za-z0-9_-]
export PORT=8099
export HOST=127.0.0.1   # açıkça loopback; ortamda HOST=0.0.0.0 varsa onu ez
pnpm demo
```

Yerel adres: `http://127.0.0.1:8099/$DEMO_TOKEN/` — yalnızca loopback.
Token sızarsa servisi yeni `DEMO_TOKEN` ile yeniden başlatın (ADR-006).

## Yol A — geçici tünel (dakikalar)

Amaç: bir kişiye telefonundan göstermek. Kalıcı marka / SEO yok.

1. Demo’yu yukarıdaki gibi loopback’te çalıştırın.
2. Tüneli yalnız o porta yönlendirin (ör. `cloudflared tunnel --url http://127.0.0.1:8099`
   veya eşdeğeri). Araç seçimi bu belgeye bağlı değildir.
3. Paylaştığınız URL **mutlaka** `…/<DEMO_TOKEN>/` yolunu içersin. Kök `/` 404/red
   döner; token’sız indeksleme istenmez.
4. Oturum bitince tüneli ve demo sürecini kapatın; token’ı bir daha kullanmayın.

Ölçüm iddiası yok: demo gecikmesi bench değildir (ADR-006 §8).

## Yol B — kalıcı alt alan adı (ters vekil)

Amaç: sabit bir deneme adresi. Hâlâ listelenmez; robots/`noindex` durur.

1. TLS’i ters vekilde sonlandırın (Caddy, nginx, Cloudflare). Uygulamayı
   `HOST=127.0.0.1` ile başlatın (önkoşullardaki gibi açıkça set edin).
2. Vekil yalnızca `/<token>/…` yolunu upstream’e iletsin; kökü reddedin veya sabit
   404 verin.
3. `DEMO_TOKEN` ortam değişkeninde kalsın; repoya ve issue’lara yazılmasın.
4. IP başına 12 istek/dk sınırı kodda: önce `CF-Connecting-IP`, yoksa
   `req.socket.remoteAddress` (`packages/demo/src/server.ts`; `X-Forwarded-For`
   okunmaz). Vekil istemcinin gönderdiği `CF-Connecting-IP` değerini **silmeli
   veya üzerine yazmalı**; aksi halde hız sınırı aşılabilir. Başlık hiç yoksa tüm
   istekler vekilin ortak adresinde birleşir ve limit paylaşılır — Cloudflare /
   benzeri önde `CF-Connecting-IP` üretmeli. Ek WAF ancak bundan sonra isteğe bağlıdır.

Kimlik doğrulama (şifre/OAuth) bu belgenin kapsamı dışındadır — eklenirse yeni ADR.

## Güvenlik hatırlatması

- Soru metni loglanmaz; log satırı yöntem · yol-türü · durum · süre.
- Token = “linki bilen görür”; bu erişim denetimi değildir.
- Gerçek `hukuk.db` ile demoda da kapsam tüketici + SGK’dır; kapsam dışı uydurulmaz.
