"""Parse a mevzuat.gov.tr regulation page into articles.

Layout (verified 2026-12-12 on Mesafeli Sözleşmeler Yönetmeliği): Word HTML,
hard-wrapped lines. A chapter looks like ``İKİNCİ BÖLÜM`` + subtitle, an
article like a short title line followed by ``MADDE 5 – (1) text``. Transitional
articles read ``GEÇİCİ MADDE 1- ...``. Amendment marks such as
``(Değişik:RG-24/5/2025-32909)`` stay in the text: they are the as-of evidence
(ADR-009 §2).
"""
from __future__ import annotations

import html
import re

from pipeline.parse.mevzuat import Article, LawRecord, _detect_degisiklik

_DASH = "[-–—−]"
_HEAD = re.compile(r"^(?:\([^)]*\)\s*)?(GEÇİCİ\s+|EK\s+)?MADDE\s+(\d+(?:/[A-ZÇĞİÖŞÜ])?)\s*" + _DASH + r"\s*(.*)$", re.IGNORECASE)
_BOLUM = re.compile(r"\bBÖLÜM$", re.IGNORECASE)
_WORD_ONLY = re.compile(r"^(?:\([^)]*\)\s*)?(?:GEÇİCİ\s+|EK\s+)?MADDE(?:\s+\d+(?:/[A-ZÇĞİÖŞÜ])?)?$", re.IGNORECASE)
_ORDINAL = re.compile(r"^[A-ZÇĞİÖŞÜ]+$")


def decode_page(raw: bytes) -> str:
    """Pages come as windows-1254 (most) or UTF-16 / UTF-8 with a byte order mark (some, 2026-12)."""
    if raw[:2] in (b"\xff\xfe", b"\xfe\xff"):
        return raw.decode("utf-16", "replace")
    if raw[:3] == b"\xef\xbb\xbf":
        return raw.decode("utf-8-sig", "replace")
    return raw.decode("windows-1254", "replace")


def _lines(raw: bytes) -> list[str]:
    text = decode_page(raw)
    text = re.sub(r"(?i)</(?:p|div|h[1-6]|li|tr|table)\s*>", "\n", text)
    text = re.sub(r"<[^>]+>", "", text)
    out = [re.sub(r"\s+", " ", html.unescape(l).replace("\xa0", " ")).strip() for l in text.split("\n")]
    out = [l for l in out if l]
    # "GEÇİCİ MADDE" or "MADDE 5" alone on a line: the rest of the heading sits on the next one
    merged: list[str] = []
    for l in out:
        if merged and _WORD_ONLY.match(merged[-1]):
            merged[-1] = merged[-1] + " " + l
        else:
            merged.append(l)
    return merged


def _is_title(line: str) -> bool:
    return len(line) <= 70 and not re.search(r"[.;:,]$", line) and not re.match(r"^[\(a-zçğıöşü0-9]+\)", line)


def _title_start(L: list[str], h: int, floor: int) -> int:
    """Index where the title of the article at ``h`` starts (``h`` when it has none)."""
    t = h - 1
    if t <= floor or _HEAD.match(L[t]) or _BOLUM.search(L[t]) or not _is_title(L[t]):
        return h
    # a title wrapped over two lines: the second starts in lower case
    if L[t][0].islower() and t - 1 > floor and _is_title(L[t - 1]) and not _BOLUM.search(L[t - 1]) and not _HEAD.match(L[t - 1]):
        return t - 1
    return t


def _cut(L: list[str], h: int, floor: int) -> int:
    """Where the text of the previous article ends: before this article's title and any chapter heading."""
    cut = _title_start(L, h, floor)
    for k in range(max(floor + 1, cut - 5), cut):
        if _BOLUM.search(L[k]):  # chapter heading, maybe wrapped ("BEŞİNCİ" / "BÖLÜM")
            return k - 1 if L[k] == "BÖLÜM" and k - 1 > floor and _ORDINAL.match(L[k - 1]) else k
    return cut


def parse(raw: bytes) -> dict:
    """``{"ad": str, "maddeler": [{"madde_no", "gecici", "baslik", "metin"}]}``."""
    L = _lines(raw)
    if not L:
        raise ValueError("empty regulation page")
    heads = [i for i, l in enumerate(L) if _HEAD.match(l)]
    if not heads:
        raise ValueError("no articles found")
    maddeler: list[dict] = []
    for n, h in enumerate(heads):
        m = _HEAD.match(L[h])
        floor = heads[n - 1] if n else -1
        ts = _title_start(L, h, floor)
        baslik = " ".join(L[ts:h])
        stop = _cut(L, heads[n + 1], h) if n + 1 < len(heads) else len(L)
        body = " ".join([m.group(3)] + L[h + 1:stop]).strip()
        maddeler.append({"madde_no": m.group(2), "gecici": bool(m.group(1) and m.group(1).strip().upper() == "GEÇİCİ"),
                         "baslik": baslik, "metin": re.sub(r"\s+", " ", body)})
    return {"ad": L[0], "maddeler": maddeler}


def _kimlik_no(madde: dict) -> str:
    """``12/A`` -> ``12A``; transitional -> ``gecici-1`` (same convention as statutes)."""
    no = madde["madde_no"].replace("/", "")
    return f"gecici-{no}" if madde["gecici"] else no


def kayit(slug: str, mevzuat_no: str, ad: str, raw: bytes) -> LawRecord:
    """A ``LawRecord`` (tur ``yonetmelik``) ready for ``ingest.insert_laws``; ids are ``y:<slug>/<no>``."""
    articles: list[Article] = []
    seen: set[str] = set()
    for m in parse(raw)["maddeler"]:
        uid = f"y:{slug}/{_kimlik_no(m)}"
        if uid in seen:
            continue
        seen.add(uid)
        articles.append(Article(id=uid, madde_no=_kimlik_no(m), baslik=m["baslik"] or None, metin=m["metin"],
                                degisiklik=_detect_degisiklik(m["metin"]), sira=len(articles)))
    return LawRecord(id=f"y:{slug}", tur="yonetmelik", ad=ad, kabul_tarihi=None, rg_tarih=None, rg_sayi=None,
                     kaynak_url=f"https://www.mevzuat.gov.tr/mevzuat?MevzuatNo={mevzuat_no}&MevzuatTur=7&MevzuatTertip=5",
                     articles=articles)
