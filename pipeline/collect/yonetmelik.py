"""Polite collector for regulation (yönetmelik) pages on mevzuat.gov.tr.

Same contract as ``laws.py`` (one request per second, descriptive User-Agent,
backoff, durable cache) with a different URL shape, verified 2026-12-12::

    https://www.mevzuat.gov.tr/MevzuatMetin/yonetmelik/7.<tertip>.<mevzuat_no>.htm

``tur=7`` is yönetmelik. Slugs are the ``y:<slug>/<madde>`` ids of ADR-009; the
mevzuat numbers come from the official listing on ticaret.gov.tr / mevzuat.gov.tr.
"""
from __future__ import annotations

import json
import re
import time
from pathlib import Path

from .laws import RateLimiter, _http_get, _sha256

ROOT = Path(__file__).resolve().parents[2]
CACHE_DIR = ROOT / "data" / "raw" / "yonetmelik"
INDEX_PATH = CACHE_DIR / "index.json"
BASE = "https://www.mevzuat.gov.tr/MevzuatMetin/yonetmelik"
TUR = 7
TERTIP = 5

#: slug -> official title and mevzuat number. Add a row to collect another one.
YONETMELIKLER: dict[str, dict[str, str]] = {
    "mesafeli-sozlesmeler": {"no": "20237", "ad": "Mesafeli Sözleşmeler Yönetmeliği"},
}

_ERROR = re.compile(r"ErrorPage|Mevzuat\s+Bilgi\s+Sistemi", re.IGNORECASE)
_MADDE = re.compile(r"\bMADDE\s+\d+\s*[–-]", re.IGNORECASE)


def url_for(no: str, tertip: int = TERTIP) -> str:
    if not re.fullmatch(r"\d{1,6}", no):
        raise ValueError(f"mevzuat number must be digits: {no!r}")
    return f"{BASE}/{TUR}.{tertip}.{no}.htm"


def cache_path(no: str, tertip: int = TERTIP) -> Path:
    return CACHE_DIR / f"{TUR}.{tertip}.{no}.htm"


def valid_page(raw: bytes) -> bool:
    """A real regulation page: not the site error page, and it has numbered articles."""
    if len(raw) < 1500:
        return False
    text = raw.decode("windows-1254", "replace")
    if _ERROR.search(text[:4000]):
        return False
    plain = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", text))
    return bool(_MADDE.search(plain))


def fetch(slug: str, limiter: RateLimiter | None = None, force: bool = False) -> dict | None:
    """Fetch (or reuse) one regulation; ``None`` when the page is not valid."""
    meta = YONETMELIKLER[slug]
    no = meta["no"]
    path = cache_path(no)
    if path.exists() and not force and valid_page(path.read_bytes()):
        return {"slug": slug, "no": no, "path": path.name, "cached": True}
    limiter = limiter or RateLimiter()
    url = url_for(no)
    raw = _http_get(url, limiter)
    if raw is None or not valid_page(raw):
        print(f"[yonetmelik] {slug}: no valid page at {url}", flush=True)
        return None
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_bytes(raw)
    tmp.replace(path)
    index = json.loads(INDEX_PATH.read_text(encoding="utf-8")) if INDEX_PATH.exists() else {}
    index[slug] = {"no": no, "ad": meta["ad"], "url": url, "path": path.name,
                   "sha256": _sha256(raw), "bytes": len(raw),
                   "fetched_at": time.strftime("%Y-%m-%dT%H:%M:%S")}
    INDEX_PATH.write_text(json.dumps(index, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
                          encoding="utf-8")
    print(f"[yonetmelik] {slug}: fetched {url} ({len(raw)} bytes)", flush=True)
    return {"slug": slug, "no": no, "path": path.name, "cached": False}


def collect(force: bool = False) -> tuple[list[dict], list[str]]:
    limiter = RateLimiter()
    found: list[dict] = []
    missing: list[str] = []
    for slug in YONETMELIKLER:
        try:
            rec = fetch(slug, limiter=limiter, force=force)
        except Exception as exc:  # noqa: BLE001 - one bad page must not stop the rest
            print(f"[yonetmelik] {slug}: unexpected error: {exc}", flush=True)
            rec = None
        (found if rec else missing).append(rec or slug)
    return found, missing
