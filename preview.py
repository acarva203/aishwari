"""Loopback-only portfolio preview backed by the project's local Supabase."""
import argparse
from http.server import ThreadingHTTPServer
import json
import mimetypes
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

from api.stars import COUNTRIES, handler, star_totals
from export import IMAGES, STUDIES, read, star_demo

ROOT = Path(__file__).resolve().parent
PUBLIC = {"index.html", "favicon.svg", "Philosopher-Bold.ttf", "intro.css", "portfolio.css",
          "figure.js", "pose.js", "intro.js", "portfolio.js", "stars.js", "studies.css", "studies.js"}
PUBLIC.update(f"{study}.html" for study in STUDIES)
PUBLIC.update(IMAGES)


def local_settings():
    """Get credentials from the local CLI without writing or printing them."""
    try:
        result = subprocess.run(
            [os.environ.get("SUPABASE_CLI", "supabase"), "status", "--env", "--output-format", "json"],
            cwd=ROOT, capture_output=True, check=True, timeout=25,
        )
        values = json.loads(result.stdout)
        url, key = values["API_URL"], values["SECRET_KEY"]
        if urlsplit(url).hostname not in ("127.0.0.1", "localhost", "::1") or not key:
            raise ValueError()
        star_totals(url, key)
        return url, key
    except (OSError, subprocess.SubprocessError, KeyError, TypeError, ValueError):
        raise SystemExit("Start the local Supabase stack and apply its migrations first. See README.md.") from None


class LocalServer(ThreadingHTTPServer):
    request_queue_size = 64


class Preview(handler):
    def origin(self):
        return "http://" + self.server.host

    def allowed(self):
        return self.headers.get("Host") == self.server.host

    def totals(self, receipt):
        # Only the preview operator can set a test country. Ignore request headers.
        return star_totals(*self.server.settings, receipt, self.server.country)

    def do_GET(self):
        if not self.allowed():
            return self.respond(403)
        path = urlsplit(self.path).path
        if path == "/api/stars":
            return super().do_GET()
        if path == "/stars-demo":
            return self.respond(200, star_demo(read("index.html")).encode(), "text/html")
        name = "index.html" if path == "/" else path.removeprefix("/")
        if name not in PUBLIC:
            return self.respond(404)
        self.respond(200, (ROOT / name).read_bytes(), mimetypes.guess_type(name)[0])

    def do_POST(self):
        if self.path != "/api/stars":
            return self.respond(404)
        super().do_POST()


def serve(port, country):
    settings = local_settings()
    with LocalServer(("127.0.0.1", port), Preview) as server:
        server.host = f"127.0.0.1:{server.server_port}"
        server.settings = settings
        server.country = country
        print(f"http://{server.host}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    parser.add_argument("--country", type=str.upper, help="Simulated two-letter country for new local visits")
    args = parser.parse_args()
    if args.country and args.country not in COUNTRIES:
        parser.error("Expected an ISO 3166-1 alpha-2 country code")
    serve(args.port, args.country)
