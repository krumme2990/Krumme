#!/usr/bin/env python3
"""Lille, hærdet statisk webserver til sikkerheds-skills-biblioteket.

Serverer KUN filer fra den mappe den peges på, og sætter security-headers
(CSP, nosniff, anti-clickjacking, no-referrer, Permissions-Policy) på hvert
svar. Ingen eksterne afhængigheder — bruger Pythons standardbibliotek, så
der er intet at installere på Pi'en ud over python3 (forudinstalleret).

Brug:   python3 server.py /sti/til/mappe
Miljø:  PORT (default 8787), BIND (default 0.0.0.0 = også på Tailscale-IP)
"""
import functools
import http.server
import os
import sys

DIRECTORY = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.getcwd()
PORT = int(os.environ.get("PORT", "8787"))
BIND = os.environ.get("BIND", "0.0.0.0")

SECURITY_HEADERS = {
    "Content-Security-Policy": (
        "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data:; connect-src 'self'; object-src 'none'; "
        "base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
    ),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "geolocation=(), camera=(), microphone=()",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
}


class Handler(http.server.SimpleHTTPRequestHandler):
    server_version = "sec-skills"   # skjul Python/SimpleHTTP-version i Server-header
    sys_version = ""

    def end_headers(self):
        for key, value in SECURITY_HEADERS.items():
            self.send_header(key, value)
        super().end_headers()

    def log_message(self, *args):
        pass  # ingen adgangslog


def main():
    handler = functools.partial(Handler, directory=DIRECTORY)
    httpd = http.server.ThreadingHTTPServer((BIND, PORT), handler)
    print(f"sec-skills server på http://{BIND}:{PORT}  (mappe: {DIRECTORY})")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        httpd.shutdown()


if __name__ == "__main__":
    main()
