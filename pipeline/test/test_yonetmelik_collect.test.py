"""Unit tests for the regulation collector helpers (no network)."""
from __future__ import annotations

import tempfile
import unittest
from pathlib import Path
from unittest import mock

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


    def test_offline_collect_uses_only_the_cache(self):
        with tempfile.TemporaryDirectory() as d, \
                mock.patch.object(y, "CACHE_DIR", Path(d)), \
                mock.patch.object(y, "_http_get", side_effect=AssertionError("network used")):
            found, missing = y.collect(allow_fetch=False)
            self.assertEqual(found, [])
            self.assertEqual(sorted(missing), sorted(y.YONETMELIKLER))
            first = next(iter(y.YONETMELIKLER.values()))["no"]
            (Path(d) / f"7.5.{first}.htm").write_bytes(_GOVDE.encode("windows-1254"))
            found, _ = y.collect(allow_fetch=False)
            self.assertEqual([f["no"] for f in found], [first])


if __name__ == "__main__":
    unittest.main()
