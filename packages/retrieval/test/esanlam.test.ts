import { test } from "node:test";
import assert from "node:assert/strict";
import { hukukTerimleri } from "../src/esanlam.ts";

test("halk dili Türk hukuk terimine köprülenir", () => {
  assert.match(hukukTerimleri("paramı geri vermiyorlar"), /bedel iadesi/);
  assert.match(hukukTerimleri("bozuk çıktı"), /ayıplı/);
  assert.match(hukukTerimleri("arabulucuya gitmem zorunlu mu"), /arabuluculuk/);
  assert.match(hukukTerimleri("hakeme başvurayım mı"), /hakem heyeti/);
  assert.match(hukukTerimleri("vites kutusu arızası"), /şanzıman|ayıp/);
  assert.match(hukukTerimleri("işten çıkınca 90 gün sağlık"), /sağlık hakkı/);
  assert.match(hukukTerimleri("eski 4077 sayılı"), /6502/);
  assert.match(hukukTerimleri("SSK'da primim yok"), /5510|506/);
  assert.match(hukukTerimleri("aldığım ürün bozuk çıktı"), /ayıplı/);
  assert.match(hukukTerimleri("işsizlik maaşı için başvurdum"), /işsizlik/);
});

test("eşleşmeyen sorgu boş ek üretir", () => {
  assert.equal(hukukTerimleri("xyzqwert asdfgh"), "");
});

test("ürün, hizmet ve satış biçimi kalıpları mahkeme diline köprülenir", () => {
  assert.match(hukukTerimleri("buzdolabım soğutmuyor"), /ayıplı mal/);
  assert.match(hukukTerimleri("kuaför saçımı bozdu"), /ayıplı hizmet/);
  assert.match(hukukTerimleri("iade parası hesabıma yatmadı"), /bedel iadesi/);
  assert.match(hukukTerimleri("kapıya gelen satıcıdan aldım"), /cayma hakkı/);
  assert.match(hukukTerimleri("sayacı söküp götürdüler"), /kaçak elektrik/);
  assert.match(hukukTerimleri("arabanın kilometresi düşürülmüş"), /ikinci el araç/);
  assert.match(hukukTerimleri("evde küf çıktı"), /gizli ayıp/);
  assert.match(hukukTerimleri("üyeliğimi kapattım ama fatura gönderiyor"), /abonelik/);
});

test("bağımsız holdout4 boşlukları: aksansız yazım dahil", () => {
  assert.match(hukukTerimleri("parami hala yatirmadilar"), /bedel iadesi/);
  assert.match(hukukTerimleri("sozlesmede tum sorumluluk bende yaziyor"), /haksız şart/);
  assert.match(hukukTerimleri("sgk nin verdigi karar icin iptal davasi"), /kurum işleminin iptali/);
  assert.match(hukukTerimleri("insaat baslamadi, projeden daire aldim"), /ön ödemeli konut/);
  assert.match(hukukTerimleri("satici kusuru gizlemis"), /gizli ayıp/);
});

test("kısa sözcükler tam sözcük olarak eşleşir, ek sözcük içinde tetiklenmez", () => {
  assert.doesNotMatch(hukukTerimleri("pilot kararı"), /ayıplı mal/);
});
