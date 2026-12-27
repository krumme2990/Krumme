#!/usr/bin/env python3
"""Henter håndsporingen første gang (ca. 28 MB) og starter appen.

Virker på Windows, Mac og Linux, og kræver kun Python 3.
Brug:   python start.py            (--hent: hent kun, start ikke serveren)
"""
import hashlib
import io
import os
import sys
import tarfile
import threading
import urllib.request
import webbrowser

HERE = os.path.dirname(os.path.abspath(__file__))
VENDOR = os.path.join(HERE, "vendor")
VERSION = "1.5.0"
MODELS = "https://storage.googleapis.com/mediapipe-models"
PACKAGE = (
    f"https://registry.npmjs.org/@mediapipe/tasks-vision/-/tasks-vision-{VERSION}.tgz",
    "a7c5ae711487d0d68b30d8d725d8fd468f89b3573a80d37d22879cab57db1350",
)
MODEL_FILES = {
    "hand_landmarker.task": (
        f"{MODELS}/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
        "fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1",
    ),
    "pose_landmarker_lite.task": (
        f"{MODELS}/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
        "59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a",
    ),
}
WASM = ("vision_wasm_internal", "vision_wasm_module_internal")
WANTED = {
    "package/vision_bundle.mjs": "vision_bundle.mjs",
    "package/LICENSE": "LICENSE",
    **{f"package/wasm/{n}.{e}": f"wasm/{n}.{e}" for n in WASM for e in ("js", "wasm")},
}


def fetch(url, sha256):
    print("  " + url.rsplit("/", 1)[1], flush=True)
    with urllib.request.urlopen(url, timeout=60) as reply:
        data = reply.read()
    if hashlib.sha256(data).hexdigest() != sha256:
        sys.exit(f"Forkert kontrolsum for {url}. Stopper.")
    return data


def write(name, data):
    path = os.path.join(VENDOR, *name.split("/"))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(data)


def download():
    marker = os.path.join(VENDOR, ".version")
    if os.path.exists(marker):
        with open(marker, encoding="utf-8") as f:
            if f.read().strip() == VERSION:
                return
    print("Henter håndsporing (kun første gang) ...")
    with tarfile.open(fileobj=io.BytesIO(fetch(*PACKAGE))) as tar:
        for member, name in WANTED.items():
            write(name, tar.extractfile(member).read())
    for name, source in MODEL_FILES.items():
        write(name, fetch(*source))
    write(".version", VERSION.encode())


if __name__ == "__main__":
    try:
        download()
    except OSError as error:
        sys.exit(f"Kunne ikke hente håndsporingen. Tjek internettet, og prøv igen.\n({error})")
    if "--hent" not in sys.argv:
        import server
        if os.environ.get("DISPLAY") or sys.platform in ("win32", "darwin"):
            threading.Timer(1, webbrowser.open, [f"http://localhost:{server.PORT}"]).start()
        try:
            server.main()
        except OSError as error:
            print(f"Appen kunne ikke starte. Er den allerede åben? Prøv http://localhost:{server.PORT}\n({error})")
            if getattr(sys, "frozen", False):
                input("Tryk Enter for at lukke.")
            sys.exit(1)
