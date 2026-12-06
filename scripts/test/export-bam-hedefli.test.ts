/**
 * Unmatched BAM rows from ust_inceleme → bam_hedefli.jsonl lines for MODE=bam_hedefli.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { bamHedefSatirlari, type UstBamSatir } from "../export-bam-hedefli.ts";

test("yalnız eşleşmeyen BAM + dolu esas/karar → jsonl nesnesi", () => {
  const rows: UstBamSatir[] = [
    {
      seviye: "bam",
      alt_daire: "İstanbul Bölge Adliye Mahkemesi 12. Hukuk Dairesi",
      alt_esas: "2022/1723",
      alt_karar: "2025/1864",
      alt_karar_id: null,
    },
    {
      seviye: "bam",
      alt_daire: "Ankara BAM 1. HD",
      alt_esas: "2021/10",
      alt_karar: "2022/20",
      alt_karar_id: "k:bam-ank-1hd-2021-10-2022-20",
    },
    {
      seviye: "ilkderece",
      alt_daire: "İstanbul 1. ATM",
      alt_esas: "2020/1",
      alt_karar: "2021/2",
      alt_karar_id: null,
    },
    {
      seviye: "bam",
      alt_daire: "İzmir BAM",
      alt_esas: "",
      alt_karar: "2020/1",
      alt_karar_id: null,
    },
  ];
  const out = bamHedefSatirlari(rows);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0], {
    esas: "2022/1723",
    karar: "2025/1864",
    daire: "İstanbul Bölge Adliye Mahkemesi 12. Hukuk Dairesi",
  });
});

test("aynı esas/karar/daire yinelenmez", () => {
  const row: UstBamSatir = {
    seviye: "bam",
    alt_daire: "X BAM 2. HD",
    alt_esas: "2020/1",
    alt_karar: "2021/2",
    alt_karar_id: null,
  };
  assert.equal(bamHedefSatirlari([row, row, { ...row, alt_daire: "  X BAM 2. HD  " }]).length, 1);
});

test("çok referanslı BAM önce gelir (ADR-001 istek sırası)", () => {
  const az: UstBamSatir = {
    seviye: "bam",
    alt_daire: "A BAM 1. HD",
    alt_esas: "2020/1",
    alt_karar: "2021/1",
    alt_karar_id: null,
    referans_sayisi: 1,
  };
  const cok: UstBamSatir = {
    seviye: "bam",
    alt_daire: "B BAM 2. HD",
    alt_esas: "2022/9",
    alt_karar: "2023/9",
    alt_karar_id: null,
    referans_sayisi: 5,
  };
  const out = bamHedefSatirlari([az, cok]);
  assert.equal(out.length, 2);
  assert.equal(out[0]!.esas, "2022/9");
  assert.equal(out[1]!.esas, "2020/1");
});
