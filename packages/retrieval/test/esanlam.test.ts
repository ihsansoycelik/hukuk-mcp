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
