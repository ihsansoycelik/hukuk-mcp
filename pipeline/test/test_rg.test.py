"""Unit tests for RG watcher helpers (no network)."""
from __future__ import annotations

import unittest

from pipeline.collect.rg import eslesen_kanunlar, fihrist_metni


class RgEslesme(unittest.TestCase):
    def test_izlenen_kanun_numaralari(self) -> None:
        html = "<html><body><h2>6502 sayılı Kanun değişikliği</h2><p>5510 prim</p></body></html>"
        self.assertEqual(eslesen_kanunlar(html), ["6502", "5510"])

    def test_alakasiz_sayi_yok(self) -> None:
        self.assertEqual(eslesen_kanunlar("<p>genel duyuru 1234</p>"), [])
        # tracked number embedded in a longer digit run must not match \b
        self.assertEqual(eslesen_kanunlar("<p>kod 65020 ve 165020</p>"), [])

    def test_script_ici_sayi_yok(self) -> None:
        html = "<html><script>var x=6502;</script><p>duyuru</p></html>"
        self.assertEqual(eslesen_kanunlar(html), [])
        self.assertNotIn("6502", fihrist_metni(html))


if __name__ == "__main__":
    unittest.main()
