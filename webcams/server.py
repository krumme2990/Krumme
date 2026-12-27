#!/usr/bin/env python3
"""Webcam-kort over Helsingør. Kun Python-standardbiblioteket.

Kør:  python3 server.py        (PORT=8788 og BIND=127.0.0.1 som standard)

/api/webcams  hele databasen
/api/status   {id: "online" | "offline" | "ukendt"}, tjekket hos kilderne, cachet i 2 min.
"""
import json
import os
import re
import sqlite3
import threading
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from email.utils import parsedate_to_datetime
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SQL, DB = ROOT / "webcams.sql", ROOT / "webcams.db"
CACHE_SECONDS = 120
STALE_SECONDS = 3 * 3600  # ældre stillbilleder regnes som offline

HEADERS = {
    "Content-Security-Policy": (
        "default-src 'self'; style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data: https://tile.openstreetmap.org; "
        "frame-src https://video.nest.com https://www.youtube-nocookie.com https://webcams.windy.com; "
        "object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    ),
    # OSM og YouTube kræver en referrer
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "X-Content-Type-Options": "nosniff",
}


def build_db():
    """Byg webcams.db fra webcams.sql, hvis den mangler eller er forældet."""
    if DB.exists() and DB.stat().st_mtime >= SQL.stat().st_mtime:
        return
    tmp = DB.with_suffix(".tmp")
    tmp.unlink(missing_ok=True)
    con = sqlite3.connect(tmp)
    con.executescript(SQL.read_text(encoding="utf-8"))
    con.close()
    tmp.replace(DB)


def load_cams():
    con = sqlite3.connect(DB)
    con.row_factory = sqlite3.Row
    try:
        return [dict(r) for r in con.execute("SELECT * FROM webcams ORDER BY id")]
    finally:
        con.close()


def fetch(url, method="GET"):
    req = urllib.request.Request(url, method=method, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=12) as r:
        return r.headers, r.read()


def is_online(cam):
    kilde, kid = cam["kilde"], cam["kilde_id"]
    if kilde == "nest":
        _, body = fetch(f"https://video.nest.com/api/dropcam/cameras.get_by_public_token?token={kid}")
        items = json.loads(body)["items"]
        return bool(items and items[0]["is_online"] and items[0]["is_streaming_enabled"])
    if kilde == "ipcamlive":
        _, body = fetch(f"https://ipcamlive.com/player/getcamerastreamstate.php?alias={kid}")
        return bool(int(json.loads(body)["details"]["streamavailable"]))
    if kilde == "youtube":
        _, body = fetch(f"https://www.youtube.com/channel/{kid}/live")
        return bool(re.search(rb'"isLiveNow":\s*true', body))
    if kilde == "windy":
        headers, _ = fetch(f"https://imgproxy.windy.com/_/normal/plain/current/{kid}/original.jpg?v=2", "HEAD")
        return time.time() - parsedate_to_datetime(headers["Last-Modified"]).timestamp() < STALE_SECONDS
    return False


def status_of(cam):
    try:
        return "online" if is_online(cam) else "offline"
    except Exception as e:  # netværksfejl eller ændret svar: vi ved det ikke
        print(f"status {cam['navn']}: {e!r}", flush=True)
        return "ukendt"


_lock = threading.Lock()
_cache = (0.0, {})


def all_status():
    global _cache
    with _lock:
        if time.time() - _cache[0] > CACHE_SECONDS:
            cams = load_cams()
            with ThreadPoolExecutor(8) as pool:
                _cache = (time.time(), dict(zip([c["id"] for c in cams], pool.map(status_of, cams))))
        return _cache[1]


class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        path = self.path.split("?")[0]
        if path == "/api/webcams":
            return self.send_json(load_cams())
        if path == "/api/status":
            return self.send_json(all_status())
        return super().do_GET()

    def send_json(self, data):
        body = json.dumps(data, ensure_ascii=False).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        for k, v in HEADERS.items():
            self.send_header(k, v)
        super().end_headers()


if __name__ == "__main__":
    build_db()
    bind, port = os.environ.get("BIND", "127.0.0.1"), int(os.environ.get("PORT", "8788"))
    print(f"Webcam-kort: http://{bind}:{port}", flush=True)
    ThreadingHTTPServer((bind, port), partial(Handler, directory=str(ROOT / "static"))).serve_forever()
