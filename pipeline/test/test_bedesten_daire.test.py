"""BAM daire filter for MODE=bam_hedefli."""
from __future__ import annotations

import unittest

from pipeline.collect.bedesten import _daire_eslesir, _daire_no, _num_eslesir


class DaireEslesir(unittest.TestCase):
    def test_daire_no_hd_and_hukuk(self) -> None:
        self.assertEqual(_daire_no("Ankara BAM 1. HD"), "1")
        self.assertEqual(_daire_no("Ankara BAM 2. Hukuk Dairesi"), "2")

    def test_empty_hedef_accepts(self) -> None:
        self.assertTrue(_daire_eslesir("", "İstanbul BAM 12. Hukuk Dairesi"))

    def test_same_chamber_across_abbrev(self) -> None:
        self.assertTrue(_daire_eslesir("Ankara BAM 12. HD", "Ankara BAM 12. Hukuk Dairesi"))

    def test_wrong_chamber_rejected_even_with_city_overlap(self) -> None:
        self.assertFalse(_daire_eslesir("Ankara BAM 1. HD", "Ankara BAM 2. Hukuk Dairesi"))

    def test_num_eslesir_still_exact(self) -> None:
        self.assertTrue(_num_eslesir("2022/1723", "2022/1723 E."))
        self.assertFalse(_num_eslesir("2022/1", "2022/1723"))


if __name__ == "__main__":
    unittest.main()
