"""Decision routing heuristic tests."""
from __future__ import annotations

import unittest

from pipeline.ontology import build_dugumler, load_sources
from pipeline.routing import apply_override, assign, load_overrides


class TestRouting(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.dugumler = build_dugumler(load_sources()["ontology"])

    def test_vehicle_decision_routes_to_vehicle_leaf(self) -> None:
        text = ("Davacı, galeriden aldığı ikinci el aracın motorunda gizli ayıp "
                "bulunduğunu, servis kayıtlarının hasarı gizlediğini ileri sürmüştür.")
        d = assign(text, self.dugumler)
        self.assertTrue(d and d.startswith("t/ayipli-mal/"), d)

    def test_substantive_branch_beats_usul(self) -> None:
        text = ("Tüketici mahkemesi ve hakem heyeti kararına rağmen satıcı, "
                "ayıplı malın bedelini iade etmemiştir.")
        d = assign(text, self.dugumler)
        self.assertFalse(d.startswith("t/usul/"), d)

    def test_unknown_text_stays_null(self) -> None:
        self.assertIsNone(assign("zzzz qqqq xxxx", self.dugumler))

    def test_deterministic(self) -> None:
        text = "Mesafeli sözleşmede cayma hakkı kullanıldı, iade yapılmadı."
        self.assertEqual(assign(text, self.dugumler), assign(text, self.dugumler))

    def test_generic_ayip_bedel_iadesi_not_konut(self) -> None:
        # KALITE / retrieval NOTES: broad "sözleşme" on konut polluted 4. HD ret
        # decisions. Generic ayıp + bedel iadesi + zamanaşımı must not land on
        # t/ayipli-mal/konut without taşınmaz cues.
        text = ("Ayıplı mal bedel iadesi zamanaşımı hakkında; satıcı sözleşmeye "
                "dayanarak iadeyi reddetmiştir.")
        d = assign(text, self.dugumler)
        self.assertIsNotNone(d)
        self.assertFalse(d.startswith("t/ayipli-mal/konut"), d)

    def test_konut_ayibi_still_routes_to_konut(self) -> None:
        text = ("Yeni aldığı dairede duvarlar nem yapıyor, müteahhit tapu "
                "tesliminden sonra ayıbı gidermiyor.")
        d = assign(text, self.dugumler)
        self.assertEqual(d, "t/ayipli-mal/konut")

    def test_override_wins_over_assign(self) -> None:
        self.assertEqual(
            apply_override("k:x", "t/ayipli-mal/konut", {"k:x": "t/ayipli-mal/arac"}),
            "t/ayipli-mal/arac",
        )
        self.assertEqual(apply_override("k:y", "t/ayipli-mal/arac", {}), "t/ayipli-mal/arac")

    def test_load_overrides_skips_underscore(self) -> None:
        from pathlib import Path
        p = Path(__file__).resolve().parents[2] / "data" / "build" / "dugum-override.json"
        ov = load_overrides(p)
        self.assertNotIn("_readme", ov)
        self.assertNotIn("_ornek", ov)


if __name__ == "__main__":
    unittest.main()
