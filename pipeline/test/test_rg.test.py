"""Unit tests for RG watcher helpers (no network)."""
from __future__ import annotations

import unittest

from pipeline.collect.rg import eslesen_kanunlar


class RgEslesme(unittest.TestCase):
    def test_izlenen_kanun_numaralari(self) -> None:
        html = "<html>6502 sayılı Kanun değişikliği ve 5510 prim</html>"
        self.assertEqual(eslesen_kanunlar(html), ["6502", "5510"])

    def test_alakasiz_sayi_yok(self) -> None:
        self.assertEqual(eslesen_kanunlar("<p>genel duyuru 1234</p>"), [])


if __name__ == "__main__":
    unittest.main()
