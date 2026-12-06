"""BAM daire filter for MODE=bam_hedefli (cubic: exporter daire must bind collector)."""
from __future__ import annotations

import unittest

from pipeline.collect.bedesten import _daire_eslesir, _num_eslesir


class DaireEslesir(unittest.TestCase):
    def test_empty_hedef_accepts(self) -> None:
        self.assertTrue(_daire_eslesir("", "İstanbul BAM 12. Hukuk Dairesi"))

    def test_same_chamber_digit(self) -> None:
        self.assertTrue(
            _daire_eslesir(
                "İstanbul Bölge Adliye Mahkemesi 12. Hukuk Dairesi",
                "İstanbul BAM 12. Hukuk Dairesi",
            )
        )

    def test_wrong_chamber_rejected(self) -> None:
        self.assertFalse(
            _daire_eslesir(
                "İstanbul Bölge Adliye Mahkemesi 12. Hukuk Dairesi",
                "Ankara BAM 3. Hukuk Dairesi",
            )
        )

    def test_num_eslesir_still_exact(self) -> None:
        self.assertTrue(_num_eslesir("2022/1723", "2022/1723 E."))
        self.assertFalse(_num_eslesir("2022/1", "2022/1723"))


if __name__ == "__main__":
    unittest.main()
