"""Unit tests for RG watcher helpers (no network)."""
from __future__ import annotations

import unittest

from pipeline.collect.rg import eslesen_kanunlar, eslesmeler, fihrist_metni


def _sayfa(*maddeler: str, ek: str = "") -> str:
    """Minimal copy of the real fihrist layout: items live in div.fihrist-item."""
    govde = "".join(
        f'<div class="fihrist-item mb-1"><a href="https://www.resmigazete.gov.tr/eskiler/{i}.pdf">{m}</a></div>'
        for i, m in enumerate(maddeler)
    )
    return f'<html><body><div id="html-content">{govde}</div>{ek}</body></html>'


# The real page carries an archive search form whose year <select> lists every
# year from 2026 down to 1921, so "2004" (İİK) appeared on every single day.
YIL_SECICI = '<select>' + "".join(f'<option value="{y}">{y}</option>' for y in range(2026, 1920, -1)) + "</select>"


class RgEslesme(unittest.TestCase):
    def test_sayili_atif_eslesir(self) -> None:
        html = _sayfa("–– 6502 sayılı Kanunun uygulanmasına ilişkin Tebliğ", "–– 5510 sayılı Kanun kapsamında Karar")
        self.assertEqual(eslesen_kanunlar(html), ["6502", "5510"])

    def test_kanun_adi_eslesir(self) -> None:
        html = _sayfa(
            "–– Tüketici Hakem Heyetlerine Başvurularda Parasal Sınırlar Hakkında Tebliğ",
            "–– İCRA VE İFLAS KANUNU İLE BAZI KANUNLARDA DEĞİŞİKLİK YAPILMASINA DAİR KANUN",
        )
        self.assertEqual(eslesen_kanunlar(html), ["6502", "2004"])

    def test_yil_secici_ve_fihrist_disi_metin_eslesmez(self) -> None:
        html = _sayfa("–– Hava Hizmetleri Anlaşmasının Onaylanması Hakkında Karar (Karar Sayısı: 12018)", ek=YIL_SECICI)
        self.assertEqual(eslesen_kanunlar(html), [])
        self.assertEqual(eslesen_kanunlar(f"<p>6502 sayılı Kanun</p>{YIL_SECICI}"), [])

    def test_alakasiz_sayi_yok(self) -> None:
        self.assertEqual(eslesen_kanunlar(_sayfa("genel duyuru 1234")), [])
        # tracked number embedded in a longer digit run must not match \b
        self.assertEqual(eslesen_kanunlar(_sayfa("kod 65020 sayılı ve 165020 sayılı")), [])

    def test_script_ici_sayi_yok(self) -> None:
        html = _sayfa('duyuru<script>var x="6502 sayılı";</script>')
        self.assertEqual(eslesen_kanunlar(html), [])
        self.assertNotIn("6502", fihrist_metni(html))

    def test_torba_kanun_ve_baglanti(self) -> None:
        html = _sayfa("–– 7560 Gelir Vergisi Kanunu ile Bazı Kanunlarda Değişiklik Yapılmasına Dair Kanun")
        self.assertEqual(eslesen_kanunlar(html), [])
        self.assertEqual(
            eslesmeler(html),
            [
                {
                    "kanun": "torba",
                    "baslik": "–– 7560 Gelir Vergisi Kanunu ile Bazı Kanunlarda Değişiklik Yapılmasına Dair Kanun",
                    "url": "https://www.resmigazete.gov.tr/eskiler/0.pdf",
                }
            ],
        )


if __name__ == "__main__":
    unittest.main()
