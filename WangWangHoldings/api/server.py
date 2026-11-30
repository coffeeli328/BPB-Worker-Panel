#!/usr/bin/env python3
"""本地/侧载实时 API：GET /api/overview  /api/compare  /api/holdings  /api/detail?code="""

from __future__ import annotations

import json
import traceback
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

from realtime import build_compare, build_overview


def _json(handler: BaseHTTPRequestHandler, code: int, payload: dict) -> None:
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    handler.send_response(code)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(body)))
    handler.send_header("Access-Control-Allow-Origin", "*")
    handler.send_header("Cache-Control", "no-store")
    handler.end_headers()
    handler.wfile.write(body)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, fmt: str, *args) -> None:
        print("[api]", self.address_string(), fmt % args)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/"
        qs = parse_qs(parsed.query)
        try:
            if path in ("/api/overview", "/overview"):
                _json(self, 200, build_overview())
            elif path in ("/api/compare", "/compare"):
                days = int((qs.get("days") or ["80"])[0])
                _json(self, 200, build_compare(days))
            elif path in ("/api/holdings", "/holdings"):
                ov = build_overview()
                filt = (qs.get("entity") or ["all"])[0]
                rows = ov["holdings"]
                if filt == "huijin_group":
                    rows = [r for r in rows if r["entity"] in ("huijin", "huijin_am")]
                elif filt != "all":
                    rows = [r for r in rows if r["entity"] == filt]
                _json(
                    self,
                    200,
                    {
                        "live": True,
                        "meta": ov["meta"],
                        "list": rows,
                        "entities": [
                            {"id": "huijin", "short": "汇金"},
                            {"id": "huijin_am", "short": "汇金资管"},
                            {"id": "csfc", "short": "证金"},
                            {"id": "guoxin", "short": "国新"},
                            {"id": "chengtong", "short": "诚通"},
                        ],
                    },
                )
            elif path in ("/api/detail", "/detail"):
                code = (qs.get("code") or [""])[0]
                ov = build_overview()
                hit = next((r for r in ov["holdings"] if r["code"] == code), None)
                if not hit:
                    _json(self, 404, {"error": "not_found", "code": code})
                    return
                _json(self, 200, {"live": True, "holding": hit, "meta": ov["meta"]})
            elif path in ("/", "/api/health"):
                _json(self, 200, {"ok": True, "service": "wangwang-realtime"})
            else:
                _json(self, 404, {"error": "not_found", "path": path})
        except Exception as e:
            traceback.print_exc()
            _json(self, 500, {"error": str(e)})


def main() -> None:
    host = "0.0.0.0"
    port = int(__import__("os").environ.get("PORT", "8787"))
    httpd = ThreadingHTTPServer((host, port), Handler)
    print(f"汪汪队实时 API http://127.0.0.1:{port}/api/overview")
    httpd.serve_forever()


if __name__ == "__main__":
    main()
