#!/usr/bin/env python3
"""Локальный сервер сайта АртРэйс.

Отличия от `python3 -m http.server`:
  * нет листинга каталогов (404 вместо оглавления);
  * недоступны скрытые файлы/каталогы (.git и др.) — утечка истории репозитория;
  * security-заголовки: запрет встраивания в iframe (clickjacking), nosniff,
    строгий Content-Security-Policy, Referrer-Policy, Permissions-Policy.
Слушает только 127.0.0.1. Запуск: python3 serve.py [порт]
"""
import os
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))

HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "geolocation=(), microphone=(), camera=(), payment=()",
    "Content-Security-Policy": (
        "default-src 'self'; "
        "script-src 'self' https://cdn.jsdelivr.net; "
        "style-src 'self' 'unsafe-inline'; "
        "img-src 'self' data:; "
        "media-src 'self'; "
        "font-src 'self'; "
        "connect-src 'self' https://formsubmit.co; "
        "form-action 'self' https://formsubmit.co; "
        "frame-ancestors 'none'; "
        "base-uri 'self'; "
        "object-src 'none'"
    ),
}


class Handler(SimpleHTTPRequestHandler):
    extensions_map = SimpleHTTPRequestHandler.extensions_map.copy()
    extensions_map.update({
        ".woff2": "font/woff2",
        ".svg": "image/svg+xml",
        ".mp4": "video/mp4",
        ".webm": "video/webm",
        ".webmanifest": "application/manifest+json",
    })

    def end_headers(self):
        for key, value in HEADERS.items():
            self.send_header(key, value)
        super().end_headers()

    def list_directory(self, path):
        """Оглавление каталогов не отдаём."""
        self.send_error(404, "Not Found")
        return None

    def translate_path(self, path):
        """Закрываем доступ к скрытым файлам (.git и т.п.)."""
        resolved = super().translate_path(path)
        rel = os.path.relpath(resolved, ROOT)
        if rel != "." and any(seg.startswith(".") for seg in rel.split(os.sep)):
            return os.path.join(ROOT, "__no_such_file__")
        return resolved

    def version_string(self):
        """Не раскрываем версию Python/HTTP-сервера."""
        return "ArtRays"

    def log_message(self, format, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), format % args))


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
