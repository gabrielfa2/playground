#!/usr/bin/env python3
"""Serve esta pasta em http://localhost:8000/clivo/ como o site original.
Qualquer rota /clivo/... que nao seja arquivo recebe original.html (SPA)."""
import http.server, os, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def translate_path(self, path):
        p = path.split('?')[0].split('#')[0]
        rel = p[len('/clivo/'):] if p.startswith('/clivo/') else p.lstrip('/')
        full = os.path.join(ROOT, rel)
        if p.startswith('/clivo') and not os.path.isfile(full):
            return os.path.join(ROOT, 'original.html')
        return full

print(f"Abra: http://localhost:{PORT}/clivo/settings/appearance")
http.server.ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
