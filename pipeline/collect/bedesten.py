#!/usr/bin/env python3
"""Decision collector for bedesten.adalet.gov.tr (Ministry of Justice).

bedesten is the JSON backend behind emsal.uyap.gov.tr and mevzuat.adalet.gov.tr.
It serves Yargıtay decisions (``YARGITAYKARARI``) and regional appeal court
decisions (``ISTINAFHUKUK``) with full text. No auth, no captcha.

Verified request shapes (2026-11):

* search:  POST /emsal-karar/searchDocuments
           {"data": {"phrase": "\"ayıplı mal\"", "itemTypeList": [...],
                     "pageSize": n, "pageNumber": p,
                     "sortFields": ["KARAR_TARIHI"], "sortDirection": "desc"},
            "applicationName": "UyapMevzuat", "paging": true}
           The phrase must be wrapped in double quotes, otherwise it is ignored.
* detail:  POST /emsal-karar/getDocContent {"data": {"documentId": id}}
           -> {"data": {"content": <base64 html>}}

Politeness: one request per second (global), identifying User-Agent,
resumable (dedupes against data/raw/decisions.jsonl).

Output records match what ``pipeline/parse/karar.py::normalize`` expects:
``{"src", "id", "daire", "esas", "karar", "tarih", "durum", "metin"}``.

Usage:
    python3 pipeline/collect/bedesten.py                  # defaults
    PER_KEYWORD=60 python3 pipeline/collect/bedesten.py   # more per keyword
    MODE=bam_hedefli python3 pipeline/collect/bedesten.py # BAM ids from pending file

Pending BAM targets (MODE=bam_hedefli), one JSON object per line:
    {"esas": "2022/1723", "karar": "2025/1864", "daire": "İstanbul … 12. Hukuk Dairesi"}
Default path: data/raw/bam_hedefli.jsonl (or HUKUK_BAM_HEDEFLI).
Turkish-law domain filter (ADR-008): criminal chambers skipped; optional
ALAN_FILTRE=1 keeps only texts that mention consumer/SGK statute families.
"""
from __future__ import annotations

import base64
import json
import os
import random
import re
import sys
import time
from pathlib import Path
from urllib import request as urlrequest
from urllib.error import HTTPError, URLError

ROOT = Path(__file__).resolve().parents[2]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from pipeline.collect.decisions import html_to_text  # noqa: E402

OUT = Path(os.environ.get("HUKUK_DECISIONS", ROOT / "data" / "raw" / "decisions.jsonl"))
BAM_HEDEFLI = Path(os.environ.get("HUKUK_BAM_HEDEFLI", ROOT / "data" / "raw" / "bam_hedefli.jsonl"))
BASE = "https://bedesten.adalet.gov.tr/emsal-karar"
UA = "hukuk-mcp/0.2 (open-source legal research corpus; +https://github.com/ihsansoycelik/hukuk-mcp)"
MIN_INTERVAL = float(os.environ.get("MIN_INTERVAL", "1.0"))
PER_KEYWORD = int(os.environ.get("PER_KEYWORD", "40"))
PAGE_SIZE = 20
MODE = os.environ.get("MODE", "anahtar").strip().lower()
# ADR-008: domain filter on by default; ALAN_FILTRE=0 disables for rare full crawls.
ALAN_FILTRE = os.environ.get("ALAN_FILTRE", "1") != "0"

# Turkish consumer + SGK statute / concept markers (ASCII-folded lowercase checks).
_ALAN_ISARETLERI = (
    "6502",
    "tuketici",
    "ayipli",
    "cayma",
    "mesafeli",
    "5510",
    "4447",
    "sgk",
    "gss",
    "issizlik",
    "is kazasi",
    "hizmet tespiti",
)

#: (keyword, court types). Consumer law first, then social security.
KEYWORDS: list[tuple[str, tuple[str, ...]]] = [
    # tüketici
    ("ayıplı mal", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("ayıplı hizmet", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("gizli ayıp", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("bedel iadesi", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("ayıpsız misli", ("YARGITAYKARARI",)),
    ("tüketici hakem heyeti", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("cayma hakkı", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("mesafeli sözleşme", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("haksız şart", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("kredi kartı üyelik ücreti", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("dosya masrafı", ("YARGITAYKARARI",)),
    ("garanti belgesi", ("YARGITAYKARARI",)),
    ("paket tur", ("YARGITAYKARARI",)),
    ("devre tatil", ("YARGITAYKARARI",)),
    ("ön ödemeli konut", ("YARGITAYKARARI",)),
    ("abonelik sözleşmesi", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("kaçak elektrik", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("ikinci el araç", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("tüketici kredisi", ("YARGITAYKARARI",)),
    ("arabuluculuk dava şartı tüketici", ("YARGITAYKARARI",)),
    ("uçuş iptali", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("bagaj kaybı", ("YARGITAYKARARI",)),
    # sgk
    ("işsizlik ödeneği", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("genel sağlık sigortası prim", ("YARGITAYKARARI", "ISTINAFHUKUK")),
    ("iş kazası bildirimi", ("YARGITAYKARARI",)),
    ("hizmet tespiti", ("YARGITAYKARARI",)),
    ("kurum işleminin iptali", ("YARGITAYKARARI",)),
    ("yersiz ödeme", ("YARGITAYKARARI",)),
]

_last = 0.0


def _post(path: str, body: dict, timeout: int = 40) -> dict:
    global _last
    gap = time.monotonic() - _last
    if gap < MIN_INTERVAL:
        time.sleep(MIN_INTERVAL - gap + random.random() * 0.2)
    _last = time.monotonic()
    req = urlrequest.Request(
        f"{BASE}/{path}",
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={
            "User-Agent": UA,
            "Content-Type": "application/json",
            "Accept": "application/json",
            "AdaletApplicationName": "UyapMevzuat",
        },
        method="POST",
    )
    last: Exception | None = None
    for attempt in range(4):
        try:
            with urlrequest.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode("utf-8", "replace"))
        except HTTPError as exc:
            last = exc
            time.sleep((45 if exc.code == 429 else 2) * (attempt + 1))
        except (URLError, TimeoutError, json.JSONDecodeError) as exc:
            last = exc
            time.sleep(2 * (2 ** attempt))
    raise RuntimeError(f"{path}: {last}")


def search(phrase: str, item_type: str, page: int) -> list[dict]:
    out = _post("searchDocuments", {
        "data": {
            "pageSize": PAGE_SIZE,
            "pageNumber": page,
            "itemTypeList": [item_type],
            "phrase": f'"{phrase}"',
            "sortFields": ["KARAR_TARIHI"],
            "sortDirection": "desc",
        },
        "applicationName": "UyapMevzuat",
        "paging": True,
    })
    return ((out.get("data") or {}).get("emsalKararList")) or []


def detail(doc_id: str) -> str:
    out = _post("getDocContent", {"data": {"documentId": doc_id}, "applicationName": "UyapMevzuat"})
    b64 = (out.get("data") or {}).get("content") or ""
    if not b64:
        return ""
    return base64.b64decode(b64).decode("utf-8", "replace")


def _date(row: dict) -> str:
    m = re.match(r"(\d{2})\.(\d{2})\.(\d{4})", row.get("kararTarihiStr") or "")
    return f"{m.group(3)}-{m.group(2)}-{m.group(1)}" if m else ""


def seen_ids() -> set[str]:
    ids: set[str] = set()
    if OUT.exists():
        for line in OUT.read_text(encoding="utf-8").splitlines():
            if line.strip():
                try:
                    ids.add(str(json.loads(line)["id"]))
                except (ValueError, KeyError):
                    pass
    return ids


def _tr_fold(s: str) -> str:
    """Lowercase + strip Turkish İ combining mark so İŞSİZLİK matches issizlik."""
    return s.casefold().replace("\u0307", "")


def alan_uygun(metin: str) -> bool:
    """True when text looks like consumer or SGK Turkish law (ADR-008)."""
    if not ALAN_FILTRE:
        return True
    low = _tr_fold(metin)
    return any(m in low for m in _ALAN_ISARETLERI)


def _num_normalize(s: str) -> str:
    """Strip spaces and trailing E./K./Esas/Karar labels; keep year/number intact."""
    t = re.sub(r"\s+", "", s).strip()
    # no \b: digit→letter is not a word boundary in Python
    t = re.sub(r"(?i)(?:esas|karar|[ek]\.?)$", "", t)
    return t.strip("./")


def _num_eslesir(hedef: str, aday: str) -> bool:
    """Exact match after normalize — no substring (2022/1 must not hit 2022/1723)."""
    h = _num_normalize(hedef)
    a = _num_normalize(aday)
    return bool(h) and bool(a) and h == a


def _daire_no(s: str) -> str | None:
    """Chamber digit from '12. Hukuk' / '12. HD' / '12 HD' forms."""
    m = re.search(r"(\d+)\s*\.?\s*(?:hukuk|hd)\b", _tr_fold(s))
    return m.group(1) if m else None


def _daire_eslesir(hedef: str, aday: str) -> bool:
    """Empty hedef → accept; else require same chamber digit (HD ≡ Hukuk)."""
    h = (hedef or "").strip()
    if not h:
        return True
    a = (aday or "").strip()
    if not a:
        return False
    hn, an = _daire_no(h), _daire_no(a)
    if hn is not None:
        return an == hn
    # No chamber in hedef: city/BAM token overlap only
    ht = {t for t in re.split(r"[^a-z0-9]+", _tr_fold(h)) if len(t) >= 3}
    at = {t for t in re.split(r"[^a-z0-9]+", _tr_fold(a)) if len(t) >= 3}
    return bool(ht) and len(ht & at) >= min(2, len(ht))


def _yaz(fh, seen: set[str], row: dict, text: str, phrase: str, item_type: str) -> bool:
    rid = str(row.get("documentId") or "")
    if not rid:
        return False
    if rid in seen:
        return True  # already on disk: success for callers that match by id
    if "ceza" in (row.get("birimAdi") or "").lower():
        return False
    if len(text) < 200 or not alan_uygun(text):
        return False
    rec = {
        "src": "yargitay" if item_type == "YARGITAYKARARI" else "emsal",
        "id": rid,
        "daire": row.get("birimAdi") or "",
        "esas": row.get("esasNo") or "",
        "karar": row.get("kararNo") or "",
        "tarih": _date(row),
        "durum": row.get("kesinlesmeDurumu") or "",
        "metin": text,
        "sorgu": phrase,
        "fetched_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
    fh.write(json.dumps(rec, ensure_ascii=False) + "\n")
    fh.flush()
    seen.add(rid)
    return True


def collect_keywords(fh, seen: set[str]) -> tuple[int, int]:
    ok = err = 0
    t0 = time.time()
    start = os.environ.get("START_AT")
    keywords = KEYWORDS[[k for k, _ in KEYWORDS].index(start):] if start else KEYWORDS
    for phrase, types in keywords:
        for item_type in types:
            want = PER_KEYWORD if item_type == "YARGITAYKARARI" else max(PER_KEYWORD // 2, 10)
            got = 0
            page = 1
            while got < want:
                try:
                    rows = search(phrase, item_type, page)
                except RuntimeError as exc:
                    print(f"[bedesten] search fail {phrase!r} {item_type} p{page}: {exc}", flush=True)
                    break
                if not rows:
                    break
                for row in rows:
                    if got >= want:
                        break
                    rid = str(row.get("documentId") or "")
                    if not rid or rid in seen:
                        continue
                    if "ceza" in (row.get("birimAdi") or "").lower():
                        continue
                    try:
                        text = html_to_text(detail(rid))
                    except RuntimeError as exc:
                        err += 1
                        print(f"[bedesten] detail fail {rid}: {exc}", flush=True)
                        continue
                    if _yaz(fh, seen, row, text, phrase, item_type):
                        got += 1
                        ok += 1
                    else:
                        err += 1
                page += 1
            print(f"[bedesten] {phrase!r} {item_type}: +{got} (toplam {ok}, {time.time() - t0:.0f}s)", flush=True)
    return ok, err


def collect_bam_hedefli(fh, seen: set[str]) -> tuple[int, int]:
    """Fetch ISTINAFHUKUK decisions named in bam_hedefli.jsonl (PLAN-TR P0-B)."""
    if not BAM_HEDEFLI.exists():
        print(f"[bedesten] bam_hedefli yok: {BAM_HEDEFLI}", flush=True)
        return 0, 0
    ok = err = 0
    for line in BAM_HEDEFLI.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        try:
            hedef = json.loads(line)
        except ValueError:
            err += 1
            continue
        if not isinstance(hedef, dict):
            err += 1
            continue
        esas = str(hedef.get("esas") or "").strip()
        karar = str(hedef.get("karar") or "").strip()
        daire = str(hedef.get("daire") or "").strip()
        if not esas or not karar:
            err += 1
            continue
        phrase = f"{esas} {karar}"
        try:
            rows = search(phrase, "ISTINAFHUKUK", 1)
        except RuntimeError as exc:
            print(f"[bedesten] bam search fail {phrase!r}: {exc}", flush=True)
            err += 1
            continue
        matched = False
        for row in rows[:5]:
            rid = str(row.get("documentId") or "")
            if not rid:
                continue
            esas_no = str(row.get("esasNo") or "")
            karar_no = str(row.get("kararNo") or "")
            birim = str(row.get("birimAdi") or "")
            # Require esas+karar against metadata; when daire is set, reject wrong chamber.
            if not (_num_eslesir(esas, esas_no) and _num_eslesir(karar, karar_no)):
                continue
            if not _daire_eslesir(daire, birim):
                continue
            if rid in seen:
                ok += 1
                matched = True
                print(f"[bedesten] bam zaten var {esas} / {karar} -> {rid}", flush=True)
                break
            try:
                text = html_to_text(detail(rid))
            except RuntimeError as exc:
                err += 1
                print(f"[bedesten] bam detail fail {rid}: {exc}", flush=True)
                continue
            if _yaz(fh, seen, row, text, f"bam_hedefli:{phrase}", "ISTINAFHUKUK"):
                ok += 1
                matched = True
                print(f"[bedesten] bam eşleşti {esas} / {karar} -> {rid}", flush=True)
                break
        if not matched:
            err += 1
            print(f"[bedesten] bam eşleşmedi {esas} / {karar}", flush=True)
    return ok, err


def main() -> int:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    seen = seen_ids()
    print(f"[bedesten] mode={MODE} seen={len(seen)} alan_filtre={ALAN_FILTRE}", flush=True)
    if MODE in ("bam_hedefli", "bam", "hedefli"):
        collector = collect_bam_hedefli
    elif MODE in ("anahtar", "keyword", "keywords"):
        collector = collect_keywords
    else:
        print(f"[bedesten] bilinmeyen MODE={MODE!r}; beklenen: anahtar | bam_hedefli", file=sys.stderr)
        return 2
    with OUT.open("a", encoding="utf-8") as fh:
        ok, err = collector(fh, seen)
    print(f"[bedesten] DONE ok={ok} err={err} -> {OUT}", flush=True)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
