"""Unit tests for the regulation parser (inline sample, no network)."""
from __future__ import annotations

import unittest

from pipeline.parse.yonetmelik import kayit, parse

_SAMPLE = """<html><body>
<p>ÖRNEK SÖZLEŞMELER YÖNETMELİĞİ</p>
<p>BİRİNCİ BÖLÜM</p><p>Amaç ve Kapsam</p>
<p>Amaç</p>
<p>MADDE 1 – (1) Bu Yönetmeliğin</p><p>amacı, usulleri düzenlemektir.</p>
<p>Kapsam</p>
<p>MADDE 2 – (1) Bu</p><p>Yönetmelik uygulanır.</p>
<p>(2) Şunlara uygulanmaz;</p><p>a) Finansal hizmetler,</p><p>b) Piyango.</p>
<p>İKİNCİ BÖLÜM</p><p>Cayma</p>
<p>Cayma hakkı</p>
<p>MADDE 3 – (Değişik:RG-24/5/2025-32909) (1) Tüketici on dört gün içinde cayabilir.</p>
<p>MADDE 3/A- (Ek:RG-1/1/2024-1) (1) Ek madde.</p>
<p>BEŞİNCİ</p><p>BÖLÜM</p><p>Çeşitli</p><p>ve Son Hükümler</p>
<p>Yürürlükten kaldırılan</p><p>yönetmelik</p>
<p>MADDE 4 &#8722; (1) Eski yönetmelik</p><p>kaldırılmıştır.</p>
<p>Geçiş hükmü</p><p>GEÇİCİ MADDE</p><p>2 – (Ek:RG-4/11/2023-32359) (1) İkinci geçici madde.</p>
<p>GEÇİCİ MADDE 3</p><p>– (Ek:RG-1/1/2025-1) (1) Üçüncü geçici madde.</p>
<p>GEÇİCİ MADDE 1- (Ek:RG-4/11/2023-32359) (1) Eski sözleşmeler bu maddeden etkilenmez.</p>
</body></html>""".encode("windows-1254")


class YonetmelikAyristirici(unittest.TestCase):
    def setUp(self):
        self.r = parse(_SAMPLE)
        self.m = {(x["gecici"], x["madde_no"]): x for x in self.r["maddeler"]}

    def test_title_and_article_count(self):
        self.assertEqual(self.r["ad"], "ÖRNEK SÖZLEŞMELER YÖNETMELİĞİ")
        self.assertEqual([(x["gecici"], x["madde_no"]) for x in self.r["maddeler"]],
                         [(False, "1"), (False, "2"), (False, "3"), (False, "3/A"), (False, "4"), (True, "2"), (True, "3"), (True, "1")])

    def test_wrapped_lines_are_joined_and_titles_found(self):
        self.assertEqual(self.m[(False, "1")]["baslik"], "Amaç")
        self.assertEqual(self.m[(False, "1")]["metin"], "(1) Bu Yönetmeliğin amacı, usulleri düzenlemektir.")
        self.assertTrue(self.m[(False, "2")]["metin"].endswith("b) Piyango."))

    def test_next_title_and_chapter_do_not_leak_into_previous_article(self):
        metin = self.m[(False, "2")]["metin"]
        for sızıntı in ("İKİNCİ BÖLÜM", "Cayma hakkı", "Cayma"):
            self.assertNotIn(sızıntı, metin)
        self.assertEqual(self.m[(False, "3")]["baslik"], "Cayma hakkı")

    def test_wrapped_chapter_heading_and_wrapped_title(self):
        self.assertEqual(self.m[(False, "3/A")]["metin"], "(Ek:RG-1/1/2024-1) (1) Ek madde.")
        self.assertEqual(self.m[(False, "4")]["baslik"], "Yürürlükten kaldırılan yönetmelik")
        self.assertEqual(self.m[(False, "4")]["metin"], "(1) Eski yönetmelik kaldırılmıştır.")

    def test_heading_wrapped_between_the_word_and_the_number(self):
        self.assertEqual(self.m[(True, "2")]["baslik"], "Geçiş hükmü")
        self.assertEqual(self.m[(True, "2")]["metin"], "(Ek:RG-4/11/2023-32359) (1) İkinci geçici madde.")
        self.assertNotIn("GEÇİCİ", self.m[(False, "4")]["metin"])

    def test_heading_wrapped_after_the_number(self):
        self.assertEqual(self.m[(True, "3")]["metin"], "(Ek:RG-1/1/2025-1) (1) Üçüncü geçici madde.")
        self.assertNotIn("GEÇİCİ MADDE 3", self.m[(True, "2")]["metin"])

    def test_dash_variants(self):
        self.assertIn((False, "4"), self.m)  # U+2212 minus sign

    def test_amendment_marks_stay_in_the_text(self):
        self.assertIn("(Değişik:RG-24/5/2025-32909)", self.m[(False, "3")]["metin"])
        self.assertIn("(Ek:RG-4/11/2023-32359)", self.m[(True, "1")]["metin"])

    def test_utf16_pages_with_bom_parse_the_same(self):
        html = _SAMPLE.decode("windows-1254")
        for enc in ("utf-16", "utf-16-be"):
            raw = (b"\xff\xfe" + html.encode("utf-16-le")) if enc == "utf-16" else (b"\xfe\xff" + html.encode("utf-16-be"))
            self.assertEqual(parse(raw), self.r, enc)
        self.assertEqual(parse(b"\xef\xbb\xbf" + html.encode("utf-8")), self.r)

    def test_pages_without_articles_are_rejected(self):
        with self.assertRaises(ValueError):
            parse("<p>Başlık</p><p>Sadece metin</p>".encode("windows-1254"))


class YonetmelikKaydi(unittest.TestCase):
    def setUp(self):
        self.k = kayit("ornek", "20237", "Örnek Sözleşmeler Yönetmeliği", _SAMPLE)
        self.ids = [a.id for a in self.k.articles]

    def test_law_record_fields(self):
        self.assertEqual((self.k.id, self.k.tur, self.k.ad), ("y:ornek", "yonetmelik", "Örnek Sözleşmeler Yönetmeliği"))
        self.assertEqual(self.k.kaynak_url, "https://www.mevzuat.gov.tr/mevzuat?MevzuatNo=20237&MevzuatTur=7&MevzuatTertip=5")

    def test_ids_follow_the_statute_convention(self):
        self.assertEqual(self.ids, ["y:ornek/1", "y:ornek/2", "y:ornek/3", "y:ornek/3A", "y:ornek/4",
                                    "y:ornek/gecici-2", "y:ornek/gecici-3", "y:ornek/gecici-1"])
        self.assertEqual(len(set(self.ids)), len(self.ids))

    def test_amendment_note_is_detected(self):
        by = {a.id: a for a in self.k.articles}
        self.assertIn("RG-24/5/2025-32909", by["y:ornek/3"].degisiklik)
        self.assertIsNone(by["y:ornek/1"].degisiklik)
        self.assertEqual([a.sira for a in self.k.articles], list(range(len(self.ids))))


if __name__ == "__main__":
    unittest.main()
