#!/usr/bin/env python3
"""Resmî Gazete change watcher skeleton (PLAN-TR P2 / ADR-001).

Lists daily RG issue metadata and records which of our tracked statute numbers
appear in issue titles/summaries. Does **not** scrape full PDFs or bypass
robots; 1 request/second, identifying UA, exponential backoff on 429.

Tracked statutes (consumer + SGK core): 6502, 6098, 6100, 5510, 4447, 6325,
3095, 2004, 7201.

Usage:
    python3 pipeline/collect/rg.py                  # today (UTC+3 calendar day)
    RG_TARIH=2026-12-01 python3 pipeline/collect/rg.py
    python3 pipeline/collect/rg.py --dry-run        # print without writing

Output: data/raw/rg/index.jsonl (append-only). Downstream build can mark cards
`eskimis` when a tracked kanun appears (full re-parse is a separate job).
"""
from __future__ import annotations

import argparse
import json
import os
import random
import re
import sys
import time
from datetime import date, datetime, timedelta, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib import request as urlrequest
from urllib.error import HTTPError, URLError

ROOT = Path(__file__).resolve().parents[2]
OUT_DIR = Path(os.environ.get("HUKUK_RG_DIR", ROOT / "data" / "raw" / "rg"))
UA = "hukuk-mcp/0.2 (open-source legal research corpus; +https://github.com/ihsansoycelik/hukuk-mcp)"
MIN_INTERVAL = float(os.environ.get("MIN_INTERVAL", "1.0"))
RG_GUN = "https://www.resmigazete.gov.tr/fihrist?tarih={tarih}"

IZLENEN = ("6502", "6098", "6100", "5510", "4447", "6325", "3095", "2004", "7201")

_last = 0.0


class _MetinCikarici(HTMLParser):
    """Collect visible text from title-like tags; skip script/style."""

    def __init__(self) -> None:
        super().__init__()
        self._skip = 0
        self.parcalar: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in ("script", "style", "noscript"):
            self._skip += 1

    def handle_endtag(self, tag: str) -> None:
        if tag in ("script", "style", "noscript") and self._skip:
            self._skip -= 1

    def handle_data(self, data: str) -> None:
        if self._skip:
            return
        t = data.strip()
        if t:
            self.parcalar.append(t)


def _get(url: str, timeout: int = 40) -> str:
    global _last
    gap = time.monotonic() - _last
    if gap < MIN_INTERVAL:
        time.sleep(MIN_INTERVAL - gap + random.random() * 0.2)
    _last = time.monotonic()
    req = urlrequest.Request(url, headers={"User-Agent": UA, "Accept": "text/html"}, method="GET")
    last: Exception | None = None
    for attempt in range(4):
        try:
            with urlrequest.urlopen(req, timeout=timeout) as resp:
                return resp.read().decode("utf-8", "replace")
        except HTTPError as exc:
            last = exc
            if exc.code in (403, 404):
                raise
            if attempt < 3:
                time.sleep((45 if exc.code == 429 else 2) * (2 ** attempt))
        except (URLError, TimeoutError, ConnectionError) as exc:
            last = exc
            if attempt < 3:
                time.sleep(2 * (2 ** attempt))
    raise RuntimeError(f"GET {url}: {last}")


def _tarih_arg(s: str | None) -> str:
    if s:
        return s
    env = os.environ.get("RG_TARIH")
    if env:
        return env
    tr = datetime.now(timezone(timedelta(hours=3))).date()
    return tr.isoformat()


def fihrist_metni(html: str) -> str:
    """Visible text only (titles/summaries), not raw markup attributes."""
    p = _MetinCikarici()
    try:
        p.feed(html)
        p.close()
    except Exception:
        return re.sub(r"<[^>]+>", " ", html)
    return " ".join(p.parcalar)


def eslesen_kanunlar(html: str) -> list[str]:
    metin = fihrist_metni(html)
    hit: list[str] = []
    for no in IZLENEN:
        if re.search(rf"\b{re.escape(no)}\b", metin):
            hit.append(no)
    return hit


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description="Resmî Gazete gün izleyici (iskelet)")
    p.add_argument("--tarih", default=None, help="YYYY-MM-DD")
    p.add_argument("--dry-run", action="store_true")
    args = p.parse_args(argv)
    tarih = _tarih_arg(args.tarih)
    try:
        date.fromisoformat(tarih)
    except ValueError:
        print(f"[rg] geçersiz tarih: {tarih}", file=sys.stderr)
        return 2

    url = RG_GUN.format(tarih=tarih)
    print(f"[rg] fetch {url}", flush=True)
    try:
        html = _get(url)
    except HTTPError as exc:
        print(f"[rg] HTTP {exc.code} — kayıt yazılmadı", flush=True)
        return 1
    except RuntimeError as exc:
        print(f"[rg] hata: {exc}", flush=True)
        return 1

    kanunlar = eslesen_kanunlar(html)
    kayit = {
        "tarih": tarih,
        "url": url,
        "kanunlar": kanunlar,
        "html_bayt": len(html.encode("utf-8")),
        "fetched_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "not": "iskelet: tam değişiklik yayılımı ayrı build aşaması",
    }
    print(f"[rg] {tarih} izlenen eşleşme: {kanunlar or 'yok'}", flush=True)
    if args.dry_run:
        print(json.dumps(kayit, ensure_ascii=False))
        return 0

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / "index.jsonl"
    with out.open("a", encoding="utf-8") as fh:
        fh.write(json.dumps(kayit, ensure_ascii=False) + "\n")
    print(f"[rg] yazıldı -> {out}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
