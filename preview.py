"""Loopback-only portfolio preview with a durable, local visitor count."""
import argparse
from contextlib import closing
from hashlib import sha256
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
from pathlib import Path
import sqlite3
from urllib.parse import urlsplit
from uuid import UUID

from export import read, star_demo

ROOT = Path(__file__).resolve().parent
PUBLIC = {"index.html", "favicon.svg", "Philosopher-Bold.ttf", "intro.css", "portfolio.css",
          "figure.js", "pose.js", "intro.js", "portfolio.js", "stars.js"}


class LocalServer(ThreadingHTTPServer):
    request_queue_size = 64  # Allow simultaneous page loads in multiple tabs.


def visitors(database, receipt=None):
    """A first visit and any retries share the same unique database key."""
    with closing(sqlite3.connect(database, timeout=10)) as db, db:
        if receipt is not None:
            digest = sha256(receipt.bytes).digest()
            db.execute("INSERT OR IGNORE INTO visitors VALUES (?)", (digest,))
        return db.execute("SELECT COUNT(*) FROM visitors").fetchone()[0]


class Preview(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # No request history.

    def respond(self, status, data=b"", mime="text/plain"):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)

    def count(self, receipt=None):
        total = visitors(self.server.database, receipt)
        self.respond(200, json.dumps({"count": total}).encode(), "application/json")

    def do_GET(self):
        if self.headers.get("Host") != self.server.host:
            return self.respond(403)
        path = urlsplit(self.path).path
        if path == "/api/stars":
            return self.count()
        if path == "/stars-demo":
            return self.respond(200, star_demo(read("index.html")).encode(), "text/html")
        name = "index.html" if path == "/" else path.removeprefix("/")
        if name not in PUBLIC:
            return self.respond(404)
        data = (ROOT / name).read_bytes()
        if name == "index.html":
            data = data.replace(b'id="visitor-stars"', b'id="visitor-stars" data-api="/api/stars"')
        self.respond(200, data, mimetypes.guess_type(name)[0])

    def do_POST(self):
        if self.path != "/api/stars":
            return self.respond(404)
        if (self.headers.get("Host") != self.server.host or
                self.headers.get("Origin") != "http://" + self.server.host):
            return self.respond(403)
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if not 0 < size <= 100 or self.headers.get_content_type() != "application/json":
                return self.respond(400)
            value = json.loads(self.rfile.read(size))["receipt"]
            receipt = UUID(value)
            if receipt.version != 4 or str(receipt) != value:
                return self.respond(400)
        except (ValueError, TypeError, KeyError, AttributeError):
            return self.respond(400)
        self.count(receipt)


def serve(port, database):
    database.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(database)) as db:
        db.execute("CREATE TABLE IF NOT EXISTS visitors (digest BLOB PRIMARY KEY) WITHOUT ROWID")
    with LocalServer(("127.0.0.1", port), Preview) as server:
        server.host = f"127.0.0.1:{server.server_port}"
        server.database = database
        print(f"http://{server.host}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--database", type=Path, default=ROOT / "build" / "visitors.sqlite3")
    args = parser.parse_args()
    serve(args.port, args.database)
