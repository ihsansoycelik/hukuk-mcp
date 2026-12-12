import test from "node:test";
import assert from "node:assert/strict";
import { idTuru } from "@hukuk/schema";
import { dogrulaId } from "../src/dogrulaKimlik.ts";
import type { CorpusPort } from "../src/ports.ts";

const emptyCorpus = {
  maddeGetir: () => null,
  kararGetir: () => null,
  kanunVarMi: () => false,
} as unknown as CorpusPort;

const KAYIT = {
  id: "y:mesafeli-sozlesmeler/9",
  baslik: "Cayma hakkı",
  metin: "(1) Tüketici, on dört gün içinde cayma hakkına sahiptir.",
  degisiklik: null,
  kaynak_url: "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=20237&MevzuatTur=7&MevzuatTertip=5",
};
const dolu = {
  maddeGetir: (id: string) => (id === KAYIT.id ? KAYIT : null),
  maddeNumaralari: (m: string) => (m === "y:mesafeli-sozlesmeler" ? ["1", "2", "9", "12A", "gecici-1"] : []),
  kararGetir: () => null,
  kanunVarMi: () => false,
} as unknown as CorpusPort;

test("korpusta olmayan yönetmelik → KAPSAM, uydurma madde yok (ADR-009)", () => {
  assert.equal(idTuru("y:mesafeli-sozlesmeler/7"), "yonetmelik");
  const a = dogrulaId(emptyCorpus, "y:mesafeli-sozlesmeler/7");
  assert.equal(a.tur, "yonetmelik");
  assert.equal(a.durum, "KAPSAM");
  assert.ok(a.aciklama.includes("korpusta yok"));
});

test("y: kimlik korpusta varsa DOGRU, kaynak bağlantısıyla", () => {
  const a = dogrulaId(dolu, "y:mesafeli-sozlesmeler/9");
  assert.equal(a.durum, "DOGRU");
  assert.equal(a.kimlik, KAYIT.id);
  assert.ok(a.aciklama.includes("Cayma hakkı") && a.aciklama.includes("mevzuat.gov.tr"));
});

test("yönetmelik korpusta ama madde yok → YOK, son madde numarasıyla", () => {
  const a = dogrulaId(dolu, "y:mesafeli-sozlesmeler/99");
  assert.equal(a.durum, "YOK");
  assert.ok(a.aciklama.includes("son madde 12"), a.aciklama);
});

test("tarihli y: kimliği doğrulanamaz: sürüm geçmişi tutulmuyor", () => {
  const a = dogrulaId(dolu, "y:mesafeli-sozlesmeler/9@2019-01-01");
  assert.equal(a.durum, "KAPSAM");
  assert.ok(a.aciklama.includes("sürüm"));
});

test("y: kimliği ek ve geçici madde biçimlerini de tanır", () => {
  for (const id of ["y:tuketici-kredisi/12A", "y:paket-tur/gecici-1", "y:ornek/ek-2"]) assert.equal(idTuru(id), "yonetmelik", id);
  assert.equal(idTuru("y:ornek/"), "bilinmiyor");
  assert.equal(idTuru("y:ornek/abc"), "bilinmiyor");
});
