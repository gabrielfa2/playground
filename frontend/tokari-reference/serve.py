#!/usr/bin/env python3
"""Serve esta pasta em http://localhost:8000/tokari/ como o site original.
Qualquer rota /tokari/... que nao seja arquivo recebe original.html (SPA)."""
import http.server, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def translate_path(self, path):
        p = path.split('?')[0].split('#')[0]
        rel = p[len('/tokari/'):] if p.startswith('/tokari/') else p.lstrip('/')
        full = os.path.join(ROOT, rel)
        if p.startswith('/tokari') and not os.path.isfile(full):
            return os.path.join(ROOT, 'original.html')
        return full

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

print(f"Abra: http://localhost:{PORT}/tokari/")
http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
