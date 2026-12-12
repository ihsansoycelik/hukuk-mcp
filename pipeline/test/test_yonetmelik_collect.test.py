"""Unit tests for the regulation collector helpers (no network)."""
from __future__ import annotations

import unittest

from pipeline.collect import yonetmelik as y

_GOVDE = ("<p>MESAFELİ SÖZLEŞMELER YÖNETMELİĞİ</p><p>Amaç</p>"
          "<p>MADDE 1 – (1) Bu Yönetmeliğin amacı</p>" + "x" * 1600)


class YonetmelikToplayici(unittest.TestCase):
    def test_url_shape_is_the_verified_one(self):
        self.assertEqual(y.url_for("20237"),
                         "https://www.mevzuat.gov.tr/MevzuatMetin/yonetmelik/7.5.20237.htm")

    def test_number_must_be_digits(self):
        for bad in ("", "20237/../x", "20 237", "abc"):
            with self.assertRaises(ValueError):
                y.url_for(bad)

    def test_valid_page_needs_numbered_articles(self):
        self.assertTrue(y.valid_page(_GOVDE.encode("windows-1254")))
        self.assertFalse(y.valid_page(("<p>Mevzuat Bilgi Sistemi</p>" + _GOVDE).encode("windows-1254")))
        self.assertFalse(y.valid_page(b"<html>ErrorPage</html>"))
        self.assertFalse(y.valid_page(("<p>no articles here</p>" + "x" * 2000).encode("windows-1254")))

    def test_utf16_page_is_valid(self):
        self.assertTrue(y.valid_page(b"\xff\xfe" + _GOVDE.encode("utf-16-le")))

    def test_registry_slugs_are_ids_and_numbers_are_digits(self):
        for slug, meta in y.YONETMELIKLER.items():
            self.assertEqual(slug, slug.lower())
            self.assertNotIn(" ", slug)
            self.assertTrue(meta["no"].isdigit() and meta["ad"])


if __name__ == "__main__":
    unittest.main()
